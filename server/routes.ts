import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { notificationService } from "./notifications";
import type { NotificationEventType } from "@shared/schema";

// Bootstrap admin emails - these users will automatically get admin privileges on first registration
const BOOTSTRAP_ADMIN_EMAILS = ["trkrvmr@gmail.com", "trkvmv@gmail.com"];

// Configure multer for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "./uploads/avatars";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req: any, file, cb) => {
    const userId = req.user?.claims?.sub || "unknown";
    const ext = path.extname(file.originalname);
    cb(null, `${userId}-${Date.now()}${ext}`);
  },
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type"));
    }
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // User Profile (base profile with gender)
  app.get("/api/user-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getProfile(userId);
      
      if (!profile) {
        profile = await storage.createProfile({ userId, role: "recipient" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  // Registration endpoint - sets locked fields and marks profile complete
  app.post("/api/register-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { phone, email, birthDate, gender } = req.body;
      
      // Server-side validation
      // Phone validation
      if (!phone || typeof phone !== 'string' || phone.length < 10) {
        return res.status(400).json({ message: "Введите корректный номер телефона (минимум 10 символов)" });
      }
      if (!/^[\d\s\+\-\(\)]+$/.test(phone)) {
        return res.status(400).json({ message: "Номер телефона может содержать только цифры и символы +, -, (, )" });
      }
      
      // Email validation
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: "Email обязателен" });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: "Введите корректный email" });
      }
      
      // Birth date validation
      if (!birthDate || typeof birthDate !== 'string') {
        return res.status(400).json({ message: "Дата рождения обязательна" });
      }
      const parsedBirthDate = new Date(birthDate);
      if (isNaN(parsedBirthDate.getTime())) {
        return res.status(400).json({ message: "Некорректная дата рождения" });
      }
      const today = new Date();
      if (parsedBirthDate > today) {
        return res.status(400).json({ message: "Дата рождения не может быть в будущем" });
      }
      const age = today.getFullYear() - parsedBirthDate.getFullYear();
      const monthDiff = today.getMonth() - parsedBirthDate.getMonth();
      const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsedBirthDate.getDate()) ? age - 1 : age;
      if (actualAge < 18) {
        return res.status(400).json({ message: "Вам должно быть не менее 18 лет" });
      }
      
      // Gender validation
      if (!gender || (gender !== 'male' && gender !== 'female')) {
        return res.status(400).json({ message: "Выберите пол (male или female)" });
      }
      
      let profile = await storage.getProfile(userId);
      
      // Check if profile is already complete (prevent re-registration)
      if (profile?.profileCompleted) {
        return res.status(400).json({ message: "Профиль уже зарегистрирован" });
      }
      
      const normalizedEmail = email.trim().toLowerCase();
      
      // Check if this email should be bootstrapped as admin
      // Only grant admin if: email matches one of the bootstrap emails AND no admins exist yet
      let shouldBeAdmin = false;
      const isBootstrapEmail = BOOTSTRAP_ADMIN_EMAILS.some(e => e.toLowerCase() === normalizedEmail);
      if (isBootstrapEmail) {
        const existingAdmins = await storage.getAllAdmins();
        if (existingAdmins.length === 0) {
          shouldBeAdmin = true;
          console.log(`Bootstrapping first admin: ${normalizedEmail}`);
        }
      }
      
      const registrationData = {
        phone: phone.trim(),
        email: normalizedEmail,
        birthDate: parsedBirthDate,
        gender,
        profileCompleted: true,
        isAdmin: shouldBeAdmin,
      };
      
      if (!profile) {
        profile = await storage.createProfile({ userId, role: "recipient", ...registrationData });
      } else {
        profile = await storage.updateProfile(userId, registrationData);
      }
      
      // Also create recipient profile if not exists (pass email/phone for permanent share code)
      let recipientProfile = await storage.getRecipientProfile(userId);
      if (!recipientProfile) {
        await storage.createRecipientProfile({ userId }, normalizedEmail, phone.trim());
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error registering profile:", error);
      res.status(500).json({ message: "Ошибка при регистрации профиля" });
    }
  });

  app.patch("/api/user-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = { ...req.body };
      
      // Never allow client to set profileCompleted or isAdmin directly
      delete data.profileCompleted;
      delete data.isAdmin;
      
      // Convert birthDate string to Date object if present
      if (data.birthDate && typeof data.birthDate === 'string') {
        data.birthDate = new Date(data.birthDate);
      }
      
      let profile = await storage.getProfile(userId);
      
      // Admins can edit locked fields, regular users cannot
      const isAdmin = profile?.isAdmin === true;
      
      // Prevent editing locked fields if profile is complete and user is NOT admin
      if (profile?.profileCompleted && !isAdmin) {
        delete data.phone;
        delete data.email;
        delete data.birthDate;
        delete data.gender;
      }
      
      // If admin is editing locked fields, validate them
      if (isAdmin && (data.phone || data.email || data.birthDate || data.gender)) {
        // Phone validation for admin edits
        if (data.phone !== undefined) {
          if (data.phone && (typeof data.phone !== 'string' || data.phone.length < 10)) {
            return res.status(400).json({ message: "Введите корректный номер телефона (минимум 10 символов)" });
          }
          if (data.phone && !/^[\d\s\+\-\(\)]+$/.test(data.phone)) {
            return res.status(400).json({ message: "Номер телефона может содержать только цифры и символы +, -, (, )" });
          }
          if (data.phone) {
            data.phone = data.phone.trim();
          }
        }
        
        // Email validation for admin edits
        if (data.email !== undefined) {
          if (data.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(data.email)) {
              return res.status(400).json({ message: "Введите корректный email" });
            }
            data.email = data.email.trim().toLowerCase();
          }
        }
        
        // Birth date validation for admin edits
        if (data.birthDate !== undefined && data.birthDate) {
          const parsedBirthDate = data.birthDate instanceof Date ? data.birthDate : new Date(data.birthDate);
          if (isNaN(parsedBirthDate.getTime())) {
            return res.status(400).json({ message: "Некорректная дата рождения" });
          }
          const today = new Date();
          if (parsedBirthDate > today) {
            return res.status(400).json({ message: "Дата рождения не может быть в будущем" });
          }
          const age = today.getFullYear() - parsedBirthDate.getFullYear();
          const monthDiff = today.getMonth() - parsedBirthDate.getMonth();
          const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsedBirthDate.getDate()) ? age - 1 : age;
          if (actualAge < 18) {
            return res.status(400).json({ message: "Пользователь должен быть старше 18 лет" });
          }
          data.birthDate = parsedBirthDate;
        }
        
        // Gender validation for admin edits
        if (data.gender !== undefined && data.gender && data.gender !== 'male' && data.gender !== 'female') {
          return res.status(400).json({ message: "Выберите пол (male или female)" });
        }
      }
      
      if (!profile) {
        profile = await storage.createProfile({ userId, ...data });
      } else {
        profile = await storage.updateProfile(userId, data);
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(400).json({ message: "Failed to update user profile" });
    }
  });

  // Avatar upload endpoint
  app.post("/api/upload-avatar", isAuthenticated, avatarUpload.single("avatar"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      const avatarUrl = `/uploads/avatars/${file.filename}`;
      
      // Update user profile with new avatar URL
      let profile = await storage.getProfile(userId);
      if (profile) {
        profile = await storage.updateProfile(userId, { avatarUrl });
      }
      
      res.json({ avatarUrl, message: "Avatar uploaded successfully" });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      res.status(500).json({ message: "Failed to upload avatar" });
    }
  });

  // Serve uploaded files
  app.use("/uploads", (await import("express")).default.static("./uploads"));

  // ============ Admin Endpoints ============
  
  // Get all admins (admin only)
  app.get("/api/admin/users", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      
      if (!profile?.isAdmin) {
        return res.status(403).json({ message: "Доступ запрещён. Требуются права администратора." });
      }
      
      const admins = await storage.getAllAdmins();
      res.json(admins);
    } catch (error) {
      console.error("Error fetching admins:", error);
      res.status(500).json({ message: "Ошибка при получении списка администраторов" });
    }
  });
  
  // Manage admin privileges (admin only)
  app.post("/api/admin/privileges", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { targetUserId, makeAdmin } = req.body;
      
      // Get requesting user's profile
      const requestingProfile = await storage.getProfile(userId);
      
      if (!requestingProfile?.isAdmin) {
        return res.status(403).json({ message: "Доступ запрещён. Требуются права администратора." });
      }
      
      // Validate input
      if (!targetUserId || typeof makeAdmin !== 'boolean') {
        return res.status(400).json({ message: "Требуется targetUserId и makeAdmin (boolean)" });
      }
      
      // Get target user's profile
      const targetProfile = await storage.getProfile(targetUserId);
      if (!targetProfile) {
        return res.status(404).json({ message: "Пользователь не найден" });
      }
      
      // Prevent self-demotion if last admin
      if (!makeAdmin && targetUserId === userId) {
        const allAdmins = await storage.getAllAdmins();
        if (allAdmins.length <= 1) {
          return res.status(400).json({ message: "Невозможно снять права с последнего администратора" });
        }
      }
      
      // Update admin status
      const updatedProfile = await storage.setAdminStatus(targetUserId, makeAdmin);
      
      console.log(`Admin ${userId} ${makeAdmin ? 'granted' : 'revoked'} admin privileges for user ${targetUserId}`);
      
      res.json({ 
        success: true, 
        message: makeAdmin ? "Права администратора выданы" : "Права администратора отозваны",
        profile: updatedProfile 
      });
    } catch (error) {
      console.error("Error managing admin privileges:", error);
      res.status(500).json({ message: "Ошибка при управлении правами администратора" });
    }
  });
  
  // Find user by email (admin only) - for granting admin rights
  app.get("/api/admin/find-user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { email } = req.query;
      
      const profile = await storage.getProfile(userId);
      
      if (!profile?.isAdmin) {
        return res.status(403).json({ message: "Доступ запрещён. Требуются права администратора." });
      }
      
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: "Email обязателен" });
      }
      
      const foundProfile = await storage.getProfileByEmail(email);
      
      if (!foundProfile) {
        return res.status(404).json({ message: "Пользователь с таким email не найден" });
      }
      
      res.json(foundProfile);
    } catch (error) {
      console.error("Error finding user:", error);
      res.status(500).json({ message: "Ошибка при поиске пользователя" });
    }
  });

  // Legacy profile endpoints
  app.get("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getProfile(userId);
      
      if (!profile) {
        profile = await storage.createProfile({ userId, role: "recipient" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.patch("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getProfile(userId);
      
      // Track security-sensitive changes
      const securityChanges: string[] = [];
      if (profile) {
        if (req.body.email !== undefined && req.body.email !== profile.email) {
          securityChanges.push(req.body.email ? `Email изменён на: ${req.body.email}` : "Email удалён");
        }
        if (req.body.phone !== undefined && req.body.phone !== profile.phone) {
          securityChanges.push(req.body.phone ? `Телефон изменён на: ${req.body.phone}` : "Телефон удалён");
        }
      }
      
      if (!profile) {
        profile = await storage.createProfile({ userId, ...req.body });
      } else {
        profile = await storage.updateProfile(userId, req.body);
      }
      
      // Send security notification if sensitive fields changed
      if (securityChanges.length > 0) {
        const now = new Date();
        const changeDateTime = now.toLocaleString('ru-RU', { 
          day: 'numeric', month: 'long', year: 'numeric', 
          hour: '2-digit', minute: '2-digit' 
        });
        
        notificationService.triggerNotification({
          userId,
          eventType: "security_settings_changed",
          variables: {
            changeDateTime,
            changedSettings: securityChanges.join("\n")
          }
        });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(400).json({ message: "Failed to update profile" });
    }
  });

  // Recipient Profile (private data)
  app.get("/api/recipient-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getRecipientProfile(userId);
      
      if (!profile) {
        // Get user profile to get email/phone for permanent share code
        const userProfile = await storage.getProfile(userId);
        profile = await storage.createRecipientProfile(
          { userId }, 
          userProfile?.email || undefined, 
          userProfile?.phone || undefined
        );
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching recipient profile:", error);
      res.status(500).json({ message: "Failed to fetch recipient profile" });
    }
  });

  app.patch("/api/recipient-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getRecipientProfile(userId);
      
      if (!profile) {
        // Get user profile to get email/phone for permanent share code
        const userProfile = await storage.getProfile(userId);
        profile = await storage.createRecipientProfile(
          { userId, ...req.body }, 
          userProfile?.email || undefined, 
          userProfile?.phone || undefined
        );
      } else {
        profile = await storage.updateRecipientProfile(userId, req.body);
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating recipient profile:", error);
      res.status(400).json({ message: "Failed to update recipient profile" });
    }
  });

  // Lookup recipient by share code (for patrons to link)
  app.get("/api/recipient/lookup/:code", isAuthenticated, async (req: any, res) => {
    try {
      const recipient = await storage.getRecipientByShareCode(req.params.code);
      
      if (!recipient) {
        return res.status(404).json({ message: "Recipient not found" });
      }
      
      if (!recipient.acceptingSurprises) {
        return res.status(400).json({ message: "Recipient is not accepting surprises" });
      }
      
      // Return only public info (no sizes, addresses)
      res.json({
        userId: recipient.userId,
        favoriteColors: recipient.favoriteColors,
        flowerPreferences: recipient.flowerPreferences,
      });
    } catch (error) {
      console.error("Error looking up recipient:", error);
      res.status(500).json({ message: "Failed to lookup recipient" });
    }
  });

  // Patron Profile
  app.get("/api/patron-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getPatronProfile(userId);
      
      if (!profile) {
        profile = await storage.createPatronProfile({ userId });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching patron profile:", error);
      res.status(500).json({ message: "Failed to fetch patron profile" });
    }
  });

  app.patch("/api/patron-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getPatronProfile(userId);
      
      if (!profile) {
        profile = await storage.createPatronProfile({ userId, ...req.body });
      } else {
        profile = await storage.updatePatronProfile(userId, req.body);
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating patron profile:", error);
      res.status(400).json({ message: "Failed to update patron profile" });
    }
  });

  // Patron - Link Partner by Code
  app.post("/api/patron/partner-link", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { code } = req.body;
      
      if (!code) {
        return res.status(400).json({ message: "Partner code is required" });
      }
      
      const recipient = await storage.getRecipientByShareCode(code);
      if (!recipient) {
        return res.status(404).json({ message: "Recipient not found" });
      }
      
      if (!recipient.acceptingSurprises) {
        return res.status(400).json({ message: "Recipient is not accepting surprises" });
      }
      
      await storage.updatePatronProfile(userId, { linkedRecipientCode: code });
      
      // Trigger notification to recipient about new partner
      const patronUserProfile = await storage.getProfile(userId);
      notificationService.triggerNotification({
        userId: recipient.userId,
        eventType: "partner_linked",
        variables: {
          partnerName: patronUserProfile?.firstName || "Партнёр"
        }
      });
      
      res.json({ success: true, recipientId: recipient.userId });
    } catch (error) {
      console.error("Error linking partner:", error);
      res.status(500).json({ message: "Failed to link partner" });
    }
  });

  // Patron - Get Partner Profile (shared info only)
  app.get("/api/patron/partner-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const patronProfile = await storage.getPatronProfile(userId);
      
      if (!patronProfile?.linkedRecipientCode) {
        return res.status(404).json({ message: "No partner linked" });
      }
      
      const recipient = await storage.getRecipientByShareCode(patronProfile.linkedRecipientCode);
      if (!recipient) {
        return res.status(404).json({ message: "Partner not found" });
      }
      
      const wishlist = await storage.getPublicWishlistItems(recipient.userId);
      
      res.json({
        triggers: recipient.dislikes ? [recipient.dislikes] : [],
        wishlist: wishlist,
        feedback: null
      });
    } catch (error) {
      console.error("Error fetching partner profile:", error);
      res.status(500).json({ message: "Failed to fetch partner profile" });
    }
  });

  // Patron - Saved Items (Inspiration Library)
  app.get("/api/patron/saved-items", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getPatronSavedItems(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching saved items:", error);
      res.status(500).json({ message: "Failed to fetch saved items" });
    }
  });

  app.post("/api/patron/saved-items", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const item = await storage.createPatronSavedItem({ ...req.body, patronId: userId });
      res.json(item);
    } catch (error) {
      console.error("Error creating saved item:", error);
      res.status(400).json({ message: "Failed to create saved item" });
    }
  });

  app.delete("/api/patron/saved-items/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deletePatronSavedItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting saved item:", error);
      res.status(500).json({ message: "Failed to delete saved item" });
    }
  });

  // Recipient - Partner Link (link to patron by share code)
  app.post("/api/recipient/partner-link", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { code } = req.body;
      
      if (!code) {
        return res.status(400).json({ message: "Partner code required" });
      }
      
      // Find patron by their share code (we need to add share code to patrons)
      // For now, link by searching patrons who have this recipient already linked
      // Or: patrons can generate a share code that recipients enter
      // Simple approach: store the code on recipient profile
      const updated = await storage.updateRecipientProfile(userId, { linkedPatronCode: code });
      res.json({ success: true, profile: updated });
    } catch (error) {
      console.error("Error linking partner:", error);
      res.status(500).json({ message: "Failed to link partner" });
    }
  });

  // Recipient - Partner Profile (get patron's shared info)
  app.get("/api/recipient/partner-profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const recipientProfile = await storage.getRecipientProfile(userId);
      
      if (!recipientProfile?.linkedPatronCode) {
        return res.json(null);
      }
      
      // Find the patron who linked to this recipient
      // For now return mock data - in production would look up patron's shared insights
      res.json({
        triggers: [],
        wishlist: [],
        feedback: null
      });
    } catch (error) {
      console.error("Error fetching partner profile:", error);
      res.status(500).json({ message: "Failed to fetch partner profile" });
    }
  });

  // Recipient - Saved Items (Inspiration Library)
  app.get("/api/recipient/saved-items", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getRecipientSavedItems(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching saved items:", error);
      res.status(500).json({ message: "Failed to fetch saved items" });
    }
  });

  app.post("/api/recipient/saved-items", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const item = await storage.createRecipientSavedItem({ ...req.body, recipientId: userId });
      res.json(item);
    } catch (error) {
      console.error("Error creating saved item:", error);
      res.status(400).json({ message: "Failed to create saved item" });
    }
  });

  app.delete("/api/recipient/saved-items/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteRecipientSavedItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting saved item:", error);
      res.status(500).json({ message: "Failed to delete saved item" });
    }
  });

  // Wishlist
  app.get("/api/wishlist", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getWishlistItems(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.get("/api/wishlist/:userId/public", async (req, res) => {
    try {
      const items = await storage.getPublicWishlistItems(req.params.userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching public wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.post("/api/wishlist", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const item = await storage.createWishlistItem({ ...req.body, userId });
      
      // Trigger notification about new wishlist item
      notificationService.triggerNotification({
        userId,
        eventType: "wishlist_item_added",
        variables: {
          itemName: item.title
        }
      });
      
      res.json(item);
    } catch (error) {
      console.error("Error creating wishlist item:", error);
      res.status(400).json({ message: "Failed to create wishlist item" });
    }
  });

  app.delete("/api/wishlist/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteWishlistItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting wishlist item:", error);
      res.status(500).json({ message: "Failed to delete wishlist item" });
    }
  });

  // Experience Options
  app.get("/api/experience-options", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const options = await storage.getExperienceOptions(category);
      res.json(options);
    } catch (error) {
      console.error("Error fetching experience options:", error);
      res.status(500).json({ message: "Failed to fetch experience options" });
    }
  });

  app.get("/api/experience-options/:id", async (req, res) => {
    try {
      const option = await storage.getExperienceOption(req.params.id);
      if (!option) {
        return res.status(404).json({ message: "Option not found" });
      }
      res.json(option);
    } catch (error) {
      console.error("Error fetching experience option:", error);
      res.status(500).json({ message: "Failed to fetch experience option" });
    }
  });

  // Date Templates
  app.get("/api/date-templates", async (req, res) => {
    try {
      const templates = await storage.getDateTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching date templates:", error);
      res.status(500).json({ message: "Failed to fetch date templates" });
    }
  });

  // Public Scenarios (for homepage)
  app.get("/api/scenarios", async (req, res) => {
    try {
      const scenarios = await storage.getAllScenarios();
      res.json(scenarios);
    } catch (error) {
      console.error("Error fetching scenarios:", error);
      res.status(500).json({ message: "Failed to fetch scenarios" });
    }
  });

  // Public Scenario Categories (for homepage)
  app.get("/api/scenario-categories", async (req, res) => {
    try {
      const categories = await storage.getAllScenarioCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching scenario categories:", error);
      res.status(500).json({ message: "Failed to fetch scenario categories" });
    }
  });

  // Date Sessions
  app.get("/api/date-sessions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      
      let sessions;
      if (profile?.role === "patron") {
        sessions = await storage.getPatronSessions(userId);
      } else {
        sessions = await storage.getRecipientSessions(userId);
      }
      
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching date sessions:", error);
      res.status(500).json({ message: "Failed to fetch date sessions" });
    }
  });

  app.get("/api/date-sessions/:id", isAuthenticated, async (req: any, res) => {
    try {
      const session = await storage.getDateSession(req.params.id);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      const options = await storage.getSessionOptions(session.id);
      res.json({ ...session, options });
    } catch (error) {
      console.error("Error fetching date session:", error);
      res.status(500).json({ message: "Failed to fetch date session" });
    }
  });

  app.post("/api/date-sessions", isAuthenticated, async (req: any, res) => {
    try {
      const patronId = req.user.claims.sub;
      const { recipientId, templateId } = req.body;
      
      // If recipientId is provided, verify it exists
      if (recipientId) {
        const recipient = await storage.getRecipientProfile(recipientId);
        if (!recipient) {
          return res.status(400).json({ message: "Recipient not found" });
        }
        if (!recipient.acceptingSurprises) {
          return res.status(400).json({ message: "Recipient is not accepting surprises" });
        }
      }
      
      const session = await storage.createDateSession({
        patronId,
        recipientId: recipientId || "",
        templateId,
        status: "draft",
      });
      
      // Trigger "scenario_started" notification to recipient when draft is saved with recipient
      if (recipientId) {
        notificationService.triggerNotification({
          userId: recipientId,
          eventType: "scenario_started",
          variables: {},
          relatedSessionId: session.id
        });
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error creating date session:", error);
      res.status(400).json({ message: "Failed to create date session" });
    }
  });

  // Link recipient to session by share code
  app.post("/api/date-sessions/:id/link-recipient", isAuthenticated, async (req: any, res) => {
    try {
      const { code } = req.body;
      const sessionId = req.params.id;
      
      // Lookup recipient by share code
      const recipient = await storage.getRecipientByShareCode(code);
      if (!recipient) {
        return res.status(404).json({ message: "Recipient not found" });
      }
      if (!recipient.acceptingSurprises) {
        return res.status(400).json({ message: "Recipient is not accepting surprises" });
      }
      
      // Update session with recipient ID
      const session = await storage.updateDateSession(sessionId, {
        recipientId: recipient.userId,
      });
      
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      // Trigger "scenario_started" notification to recipient
      notificationService.triggerNotification({
        userId: recipient.userId,
        eventType: "scenario_started",
        variables: {},
        relatedSessionId: session.id
      });
      
      res.json(session);
    } catch (error) {
      console.error("Error linking recipient:", error);
      res.status(400).json({ message: "Failed to link recipient" });
    }
  });

  app.patch("/api/date-sessions/:id", isAuthenticated, async (req: any, res) => {
    try {
      const oldSession = await storage.getDateSession(req.params.id);
      const session = await storage.updateDateSession(req.params.id, req.body);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      // Trigger notification if status changed
      if (req.body.status && oldSession && oldSession.status !== req.body.status) {
        const statusLabels: Record<string, string> = {
          draft: "Черновик",
          pending_payment: "Ожидает оплаты",
          paid: "Оплачен",
          preparing: "Готовится",
          delivered: "Доставлен",
          completed: "Завершён",
          cancelled: "Отменён"
        };
        
        // Notify both patron and recipient
        [session.patronId, session.recipientId].forEach(userId => {
          if (userId) {
            notificationService.triggerNotification({
              userId,
              eventType: "status_changed",
              variables: {
                orderNumber: session.id.substring(0, 8).toUpperCase(),
                status: statusLabels[req.body.status] || req.body.status
              },
              relatedSessionId: session.id
            });
          }
        });
      }
      
      res.json(session);
    } catch (error) {
      console.error("Error updating date session:", error);
      res.status(400).json({ message: "Failed to update date session" });
    }
  });

  // Add option to session
  app.post("/api/date-sessions/:id/options", isAuthenticated, async (req: any, res) => {
    try {
      const { optionId, quantity = 1, customizations, notes } = req.body;
      
      const option = await storage.getExperienceOption(optionId);
      if (!option) {
        return res.status(400).json({ message: "Option not found" });
      }
      
      const sessionOption = await storage.addSessionOption({
        sessionId: req.params.id,
        optionId,
        quantity,
        priceAtSelection: option.price,
        customizations,
        notes,
      });
      
      // Recalculate session total
      const allOptions = await storage.getSessionOptions(req.params.id);
      const subtotal = allOptions.reduce((sum, opt) => {
        return sum + (parseFloat(opt.priceAtSelection) * (opt.quantity || 1));
      }, 0);
      const serviceFee = subtotal * 0.1; // 10% service fee
      
      await storage.updateDateSession(req.params.id, {
        subtotal: subtotal.toString(),
        serviceFee: serviceFee.toString(),
        total: (subtotal + serviceFee).toString(),
      });
      
      res.json(sessionOption);
    } catch (error) {
      console.error("Error adding session option:", error);
      res.status(400).json({ message: "Failed to add option" });
    }
  });

  app.delete("/api/date-sessions/:sessionId/options/:optionId", isAuthenticated, async (req: any, res) => {
    try {
      await storage.removeSessionOption(req.params.optionId);
      
      // Recalculate session total
      const allOptions = await storage.getSessionOptions(req.params.sessionId);
      const subtotal = allOptions.reduce((sum, opt) => {
        return sum + (parseFloat(opt.priceAtSelection) * (opt.quantity || 1));
      }, 0);
      const serviceFee = subtotal * 0.1;
      
      await storage.updateDateSession(req.params.sessionId, {
        subtotal: subtotal.toString(),
        serviceFee: serviceFee.toString(),
        total: (subtotal + serviceFee).toString(),
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing session option:", error);
      res.status(500).json({ message: "Failed to remove option" });
    }
  });

  // Cart operations
  
  // Get total cart count for all draft sessions for a user
  app.get("/api/cart/total", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Get all draft sessions for this user
      const sessions = await storage.getPatronSessions(userId);
      const draftSessions = sessions.filter(s => s.status === "draft");
      
      let totalItems = 0;
      let totalAmount = 0;
      
      for (const session of draftSessions) {
        const items = await storage.getCartItems(session.id);
        totalItems += items.reduce((sum, item) => sum + (item.quantity || 1), 0);
        totalAmount += items.reduce((sum, item) => {
          const price = parseFloat(item.priceAtSelection);
          const qty = item.quantity || 1;
          return sum + (price * qty);
        }, 0);
      }
      
      res.json({
        itemCount: totalItems,
        total: totalAmount.toFixed(2),
        hasDraftSession: draftSessions.length > 0,
        draftSessionId: draftSessions.length > 0 ? draftSessions[0].id : null
      });
    } catch (error) {
      console.error("Error fetching cart total:", error);
      res.status(500).json({ message: "Failed to fetch cart total" });
    }
  });

  // Get or create draft session for patron with recipient
  app.post("/api/cart/session", isAuthenticated, async (req: any, res) => {
    try {
      const patronId = req.user.claims.sub;
      const { recipientId } = req.body;
      
      if (!recipientId) {
        return res.status(400).json({ message: "Recipient ID required" });
      }
      
      const session = await storage.getOrCreateDraftSession(patronId, recipientId);
      res.json(session);
    } catch (error) {
      console.error("Error getting/creating cart session:", error);
      res.status(500).json({ message: "Failed to get cart session" });
    }
  });
  
  // Add story item to cart (without requiring DB experience option)
  app.post("/api/cart/add-story", isAuthenticated, async (req: any, res) => {
    try {
      const patronId = req.user.claims.sub;
      const { storyId, title, price, description, mood, quantity = 1 } = req.body;
      
      if (!storyId || !title || price === undefined) {
        return res.status(400).json({ message: "Story data required" });
      }
      
      // Get or create a draft session without recipient
      let session = await storage.getDraftSessionWithoutRecipient(patronId);
      if (!session) {
        session = await storage.createDraftSessionWithoutRecipient(patronId);
      }
      
      // Check if story already in cart
      const existingItems = await storage.getCartItems(session.id);
      const existingItem = existingItems.find(item => item.optionId === `story:${storyId}`);
      
      if (existingItem) {
        // Update quantity if already in cart
        const newQty = quantity;
        if (newQty <= 0) {
          // Remove item
          await storage.removeFromCart(existingItem.id);
          res.json({ success: true, removed: true, sessionId: session.id });
        } else {
          // Update quantity
          const updated = await storage.updateCartItemQuantity(existingItem.id, newQty);
          res.json({ success: true, item: updated, sessionId: session.id, updated: true });
        }
        return;
      }
      
      // Add story to cart with special story: prefix
      const item = await storage.addStoryToCart(session.id, storyId, title, price, description, mood);
      
      res.json({ success: true, item, sessionId: session.id });
    } catch (error) {
      console.error("Error adding story to cart:", error);
      res.status(500).json({ message: "Failed to add story to cart" });
    }
  });

  // Get cart items for a session
  app.get("/api/cart/:sessionId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Verify session belongs to this patron
      const session = await storage.getDateSession(req.params.sessionId);
      if (!session || session.patronId !== userId) {
        return res.status(403).json({ message: "Нет доступа к этой сессии" });
      }
      
      const items = await storage.getCartItems(req.params.sessionId);
      
      // Calculate totals
      const subtotal = items.reduce((sum, item) => {
        const price = parseFloat(item.priceAtSelection);
        const qty = item.quantity || 1;
        return sum + (price * qty);
      }, 0);
      
      res.json({
        items,
        itemCount: items.length,
        subtotal: subtotal.toFixed(2),
        serviceFee: (subtotal * 0.1).toFixed(2),
        total: (subtotal * 1.1).toFixed(2)
      });
    } catch (error) {
      console.error("Error fetching cart items:", error);
      res.status(500).json({ message: "Failed to fetch cart" });
    }
  });

  // Add item to cart
  app.post("/api/cart/:sessionId/items", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { optionId, quantity = 1 } = req.body;
      
      // Verify session belongs to this patron
      const session = await storage.getDateSession(req.params.sessionId);
      if (!session || session.patronId !== userId) {
        return res.status(403).json({ message: "Нет доступа к этой сессии" });
      }
      
      if (session.status !== 'draft') {
        return res.status(400).json({ message: "Можно добавлять только в черновик" });
      }
      
      // Get option to verify it exists and get price
      const option = await storage.getExperienceOption(optionId);
      if (!option) {
        return res.status(404).json({ message: "Опция не найдена" });
      }
      
      const item = await storage.addToCart(
        req.params.sessionId,
        optionId,
        quantity,
        option.price
      );
      
      res.json(item);
    } catch (error) {
      console.error("Error adding to cart:", error);
      res.status(500).json({ message: "Failed to add to cart" });
    }
  });

  // Update cart item quantity
  app.patch("/api/cart/:sessionId/items/:itemId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { quantity } = req.body;
      
      // Verify session belongs to this patron
      const session = await storage.getDateSession(req.params.sessionId);
      if (!session || session.patronId !== userId) {
        return res.status(403).json({ message: "Нет доступа к этой сессии" });
      }
      
      if (quantity < 1) {
        // Remove item if quantity is 0 or less
        await storage.removeFromCart(req.params.itemId);
        res.json({ success: true, removed: true });
      } else {
        const item = await storage.updateCartItemQuantity(req.params.itemId, quantity);
        res.json(item);
      }
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ message: "Failed to update cart item" });
    }
  });

  // Remove item from cart
  app.delete("/api/cart/:sessionId/items/:itemId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Verify session belongs to this patron
      const session = await storage.getDateSession(req.params.sessionId);
      if (!session || session.patronId !== userId) {
        return res.status(403).json({ message: "Нет доступа к этой сессии" });
      }
      
      await storage.removeFromCart(req.params.itemId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(500).json({ message: "Failed to remove from cart" });
    }
  });

  // Clear entire cart
  app.delete("/api/cart/:sessionId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Verify session belongs to this patron
      const session = await storage.getDateSession(req.params.sessionId);
      if (!session || session.patronId !== userId) {
        return res.status(403).json({ message: "Нет доступа к этой сессии" });
      }
      
      await storage.clearCart(req.params.sessionId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ message: "Failed to clear cart" });
    }
  });

  // Finalize cart and proceed to checkout
  app.post("/api/cart/:sessionId/checkout", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Verify session belongs to this patron
      const session = await storage.getDateSession(req.params.sessionId);
      if (!session || session.patronId !== userId) {
        return res.status(403).json({ message: "Нет доступа к этой сессии" });
      }
      
      if (session.status !== 'draft') {
        return res.status(400).json({ message: "Сессия уже в обработке" });
      }
      
      // Check cart has items
      const cartItems = await storage.getCartItems(req.params.sessionId);
      if (cartItems.length === 0) {
        return res.status(400).json({ message: "Корзина пуста" });
      }
      
      // Finalize cart - commit items and update session status
      await storage.finalizeCart(req.params.sessionId);
      
      // Get updated session
      const updatedSession = await storage.getDateSession(req.params.sessionId);
      
      res.json({
        success: true,
        session: updatedSession,
        message: "Переход к оплате"
      });
    } catch (error) {
      console.error("Error finalizing cart:", error);
      res.status(500).json({ message: "Failed to checkout" });
    }
  });

  // Notifications
  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      await storage.markNotificationRead(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification read:", error);
      res.status(500).json({ message: "Failed to mark notification read" });
    }
  });

  // Taxi Requests (safety feature for recipients)
  
  // Patron initiates taxi request - sends notification to recipient for confirmation
  app.post("/api/taxi-request/:sessionId/request", isAuthenticated, async (req: any, res) => {
    try {
      const patronId = req.user.claims.sub;
      const sessionId = req.params.sessionId;
      
      const session = await storage.getDateSession(sessionId);
      if (!session || session.patronId !== patronId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      if (!session.recipientId) {
        return res.status(400).json({ message: "No recipient linked to this session" });
      }
      
      // Create pending taxi request
      let taxiRequest = await storage.getTaxiRequest(sessionId);
      if (!taxiRequest) {
        taxiRequest = await storage.createTaxiRequest({
          sessionId,
          recipientId: session.recipientId,
          status: "pending",
        });
      } else if (taxiRequest.status === "cancelled" || taxiRequest.status === "declined") {
        taxiRequest = await storage.updateTaxiRequest(taxiRequest.id, {
          status: "pending",
          confirmedAt: null,
        });
      }
      
      // Notify recipient - interactive push notification
      notificationService.triggerNotification({
        userId: session.recipientId,
        eventType: "taxi_request_pending",
        variables: {},
        relatedSessionId: sessionId
      });
      
      // Schedule SMS reminder after 5 minutes (stored as metadata for future cron job)
      // For now, we log this - in production would use a job scheduler
      console.log(`[TaxiRequest] Pending request created for session ${sessionId}. SMS reminder should be sent at ${new Date(Date.now() + 5 * 60 * 1000).toISOString()} if not confirmed.`);
      
      res.json({ 
        success: true, 
        taxiRequest,
        message: "Taxi request sent to recipient for confirmation" 
      });
    } catch (error) {
      console.error("Error requesting taxi:", error);
      res.status(400).json({ message: "Failed to request taxi" });
    }
  });
  
  // Recipient declines taxi request
  app.post("/api/taxi-request/:sessionId/decline", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessionId = req.params.sessionId;
      
      const session = await storage.getDateSession(sessionId);
      if (!session || session.recipientId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      let taxiRequest = await storage.getTaxiRequest(sessionId);
      if (!taxiRequest) {
        return res.status(404).json({ message: "No pending taxi request found" });
      }
      
      taxiRequest = await storage.updateTaxiRequest(taxiRequest.id, {
        status: "declined",
      });
      
      res.json({ success: true, taxiRequest });
    } catch (error) {
      console.error("Error declining taxi request:", error);
      res.status(400).json({ message: "Failed to decline taxi request" });
    }
  });

  app.get("/api/taxi-request/:sessionId", isAuthenticated, async (req: any, res) => {
    try {
      const request = await storage.getTaxiRequest(req.params.sessionId);
      res.json(request || null);
    } catch (error) {
      console.error("Error fetching taxi request:", error);
      res.status(500).json({ message: "Failed to fetch taxi request" });
    }
  });

  app.post("/api/taxi-request/:sessionId/confirm", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const session = await storage.getDateSession(req.params.sessionId);
      
      if (!session || session.recipientId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      
      if (!session.includeTaxi) {
        return res.status(400).json({ message: "Taxi not included in this date" });
      }
      
      // Get recipient's address for pickup
      const recipientProfile = await storage.getRecipientProfile(userId);
      const pickupAddress = recipientProfile?.preferredDeliveryAddress === "work" 
        ? recipientProfile?.workAddress 
        : recipientProfile?.homeAddress;
      const pickupCity = recipientProfile?.preferredDeliveryAddress === "work"
        ? recipientProfile?.workCity
        : recipientProfile?.homeCity;
      
      let taxiRequest = await storage.getTaxiRequest(req.params.sessionId);
      
      if (!taxiRequest) {
        taxiRequest = await storage.createTaxiRequest({
          sessionId: req.params.sessionId,
          recipientId: userId,
          status: "confirmed",
          pickupAddress,
          pickupCity,
        });
      } else {
        taxiRequest = await storage.updateTaxiRequest(taxiRequest.id, {
          status: "confirmed",
          confirmedAt: new Date(),
          pickupAddress,
          pickupCity,
        });
      }
      
      // Trigger safety notification
      notificationService.triggerNotification({
        userId,
        eventType: "safety_feature_activated",
        variables: {},
        relatedSessionId: req.params.sessionId
      });
      
      res.json(taxiRequest);
    } catch (error) {
      console.error("Error confirming taxi request:", error);
      res.status(400).json({ message: "Failed to confirm taxi request" });
    }
  });

  // Courier pickup confirmation - triggers order_in_transit notification to patron only
  app.post("/api/date-sessions/:id/courier-pickup", isAuthenticated, async (req: any, res) => {
    try {
      const { trackingNumber, deliveryDate, deliveryTime, trackingLink } = req.body;
      const sessionId = req.params.id;
      
      const session = await storage.getDateSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      // Update session status to "preparing" if not already
      if (session.status === "paid") {
        await storage.updateDateSession(sessionId, { status: "preparing" });
      }
      
      // Notify ONLY the patron (organizer), not the recipient
      if (session.patronId) {
        notificationService.triggerNotification({
          userId: session.patronId,
          eventType: "order_in_transit",
          variables: {
            orderNumber: sessionId.substring(0, 8).toUpperCase(),
            trackingNumber: trackingNumber || "—",
            deliveryDate: deliveryDate || "—",
            deliveryTime: deliveryTime || "—",
            trackingLink: trackingLink || ""
          },
          relatedSessionId: sessionId
        });
      }
      
      res.json({ success: true, message: "Courier pickup confirmed, patron notified" });
    } catch (error) {
      console.error("Error confirming courier pickup:", error);
      res.status(400).json({ message: "Failed to confirm courier pickup" });
    }
  });

  // Scheduled job: Send date followup notifications (call via cron at 10:00 AM daily)
  app.post("/api/scheduled/date-followup", async (req, res) => {
    try {
      // Find sessions that were completed yesterday
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Get completed sessions from yesterday
      const completedSessions = await storage.getSessionsCompletedBetween(yesterday, today);
      
      let notificationsSent = 0;
      
      for (const session of completedSessions) {
        // Notify both patron and recipient
        const userIds = [session.patronId, session.recipientId].filter(Boolean) as string[];
        
        for (const userId of userIds) {
          notificationService.triggerNotification({
            userId,
            eventType: "date_followup",
            variables: {},
            relatedSessionId: session.id
          });
          notificationsSent++;
        }
      }
      
      console.log(`[ScheduledJob] date-followup: Sent ${notificationsSent} notifications for ${completedSessions.length} sessions`);
      res.json({ success: true, sessionsProcessed: completedSessions.length, notificationsSent });
    } catch (error) {
      console.error("Error running date-followup job:", error);
      res.status(500).json({ message: "Failed to run date-followup job" });
    }
  });

  // Scheduled job: Reengagement for inactive patrons (call via cron at 12:00 PM daily)
  // Triggers on day 45 after completed order with no new activity
  app.post("/api/scheduled/inactivity-reengagement", async (req, res) => {
    try {
      // Find patrons with sessions completed exactly 45 days ago who haven't started new sessions
      const inactivePatrons = await storage.getInactivePatronsAfter45Days();
      
      let notificationsSent = 0;
      
      // Curated ideas library for personalization
      const ideaLibrary = [
        "Приватный джаз-концерт на крыше небоскрёба",
        "Гастрономический детектив с шефом",
        "Секретная экскурсия в закрытый музей",
        "Романтический ужин в ботаническом саду",
        "Полёт на воздушном шаре над виноградниками",
        "Частный кинопоказ с ужином от шефа",
        "Мастер-класс по изготовлению ювелирных украшений",
        "Яхтинг с дегустацией на закате",
        "Персональная арт-экскурсия с куратором галереи"
      ];
      
      for (const patron of inactivePatrons) {
        // Get patron profile for personalization
        const profile = await storage.getProfile(patron.patronId);
        const userName = profile?.firstName || "Уважаемый гость";
        
        // Get last session info for personalization
        const lastSession = await storage.getDateSession(patron.lastSessionId);
        const lastScenarioName = "прошлого свидания";
        
        // Select 3 random ideas
        const shuffled = [...ideaLibrary].sort(() => 0.5 - Math.random());
        const selectedIdeas = shuffled.slice(0, 3);
        const suggestedIdeas = selectedIdeas.map((idea, i) => `Идея ${i + 1}: ${idea}`).join("\n");
        
        notificationService.triggerNotification({
          userId: patron.patronId,
          eventType: "inactivity_reengagement",
          variables: {
            userName,
            lastScenarioName,
            suggestedIdeas
          },
          relatedSessionId: patron.lastSessionId
        });
        notificationsSent++;
      }
      
      console.log(`[ScheduledJob] inactivity-reengagement: Sent ${notificationsSent} notifications for ${inactivePatrons.length} inactive patrons`);
      res.json({ success: true, patronsProcessed: inactivePatrons.length, notificationsSent });
    } catch (error) {
      console.error("Error running inactivity-reengagement job:", error);
      res.status(500).json({ message: "Failed to run inactivity-reengagement job" });
    }
  });

  // Scheduled job: Frequent flowers upsell (call via cron at 09:00 AM daily)
  // Triggers on day 7 after 3rd flower order within 4 months
  app.post("/api/scheduled/frequent-flowers-upsell", async (req, res) => {
    try {
      const eligiblePatrons = await storage.getPatronsWithFrequentFlowerOrders();
      
      let notificationsSent = 0;
      
      // Calculate offer deadline (14 days from now)
      const deadline = new Date();
      deadline.setDate(deadline.getDate() + 14);
      const offerDeadline = deadline.toLocaleDateString('ru-RU', { 
        day: 'numeric', month: 'long', year: 'numeric' 
      });
      
      for (const patron of eligiblePatrons) {
        const profile = await storage.getProfile(patron.patronId);
        const userName = profile?.firstName || "Уважаемый гость";
        
        notificationService.triggerNotification({
          userId: patron.patronId,
          eventType: "frequent_flowers_upsell",
          variables: {
            userName,
            offerDeadline
          },
          relatedSessionId: patron.thirdOrderSessionId
        });
        notificationsSent++;
      }
      
      console.log(`[ScheduledJob] frequent-flowers-upsell: Sent ${notificationsSent} notifications for ${eligiblePatrons.length} patrons`);
      res.json({ success: true, patronsProcessed: eligiblePatrons.length, notificationsSent });
    } catch (error) {
      console.error("Error running frequent-flowers-upsell job:", error);
      res.status(500).json({ message: "Failed to run frequent-flowers-upsell job" });
    }
  });

  // Scheduled job: Cart abandoned day 1 (call via cron at 20:00 daily)
  // Sends SMS to patrons with drafts created before 14:00 today
  app.post("/api/scheduled/cart-abandoned-day1", async (req, res) => {
    try {
      const draftSessions = await storage.getDraftSessionsCreatedBefore14Today();
      
      let notificationsSent = 0;
      
      for (const session of draftSessions) {
        const scenarioName = "вашего свидания";
        
        notificationService.triggerNotification({
          userId: session.patronId,
          eventType: "cart_abandoned_day1",
          variables: {
            scenarioName
          },
          relatedSessionId: session.id.toString()
        });
        notificationsSent++;
      }
      
      console.log(`[ScheduledJob] cart-abandoned-day1: Sent ${notificationsSent} notifications for ${draftSessions.length} drafts`);
      res.json({ success: true, draftsProcessed: draftSessions.length, notificationsSent });
    } catch (error) {
      console.error("Error running cart-abandoned-day1 job:", error);
      res.status(500).json({ message: "Failed to run cart-abandoned-day1 job" });
    }
  });

  // Scheduled job: Cart abandoned day 3 (call via cron at 10:00 daily)
  // Sends Email to patrons with drafts created 3 days ago
  app.post("/api/scheduled/cart-abandoned-day3", async (req, res) => {
    try {
      const draftSessions = await storage.getDraftSessionsCreatedOnDay3();
      
      let notificationsSent = 0;
      
      for (const session of draftSessions) {
        const scenarioName = "вашего свидания";
        
        notificationService.triggerNotification({
          userId: session.patronId,
          eventType: "cart_abandoned_day3",
          variables: {
            scenarioName
          },
          relatedSessionId: session.id.toString()
        });
        notificationsSent++;
      }
      
      console.log(`[ScheduledJob] cart-abandoned-day3: Sent ${notificationsSent} notifications for ${draftSessions.length} drafts`);
      res.json({ success: true, draftsProcessed: draftSessions.length, notificationsSent });
    } catch (error) {
      console.error("Error running cart-abandoned-day3 job:", error);
      res.status(500).json({ message: "Failed to run cart-abandoned-day3 job" });
    }
  });

  // Test notification endpoint - sends test notification via Telegram
  app.post("/api/test-notification", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getProfile(userId);
      
      if (!profile) {
        return res.status(404).json({ message: "Профиль не найден" });
      }
      
      const testMessage = `Тестовое уведомление Aethel

Это тестовое сообщение для проверки связи.
Пользователь: ${profile.firstName || "Гость"}
Время: ${new Date().toLocaleString('ru-RU', { 
  day: 'numeric', month: 'long', year: 'numeric', 
  hour: '2-digit', minute: '2-digit' 
})}`;
      
      // Send directly via Telegram, bypassing preferences
      const result = await notificationService.sendDirectTelegram(
        testMessage, 
        profile.telegramChatId || undefined
      );
      
      if (!result.success) {
        console.log(`[Test] Telegram send failed: ${result.error}`);
        return res.status(500).json({ 
          success: false, 
          message: result.error || "Ошибка отправки в Telegram" 
        });
      }
      
      console.log(`[Test] Direct Telegram notification sent for user ${userId}`);
      
      res.json({ 
        success: true, 
        message: "Тестовое уведомление отправлено в Telegram"
      });
    } catch (error) {
      console.error("Error sending test notification:", error);
      res.status(500).json({ message: "Ошибка отправки тестового уведомления" });
    }
  });

  // Privacy controls
  app.patch("/api/recipient-profile/freeze", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { freeze } = req.body;
      
      const profile = await storage.updateRecipientProfile(userId, {
        acceptingSurprises: !freeze,
      });
      
      // Trigger security notification
      const now = new Date();
      const changeDateTime = now.toLocaleString('ru-RU', { 
        day: 'numeric', month: 'long', year: 'numeric', 
        hour: '2-digit', minute: '2-digit' 
      });
      
      notificationService.triggerNotification({
        userId,
        eventType: "security_settings_changed",
        variables: {
          changeDateTime,
          changedSettings: freeze 
            ? "Приём сюрпризов: ЗАМОРОЖЕН" 
            : "Приём сюрпризов: ВКЛЮЧЁН"
        }
      });
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating freeze status:", error);
      res.status(400).json({ message: "Failed to update freeze status" });
    }
  });

  // Partner Blacklist
  app.get("/api/blacklist", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const blacklist = await storage.getBlacklist(userId);
      res.json(blacklist);
    } catch (error) {
      console.error("Error fetching blacklist:", error);
      res.status(500).json({ message: "Failed to fetch blacklist" });
    }
  });

  app.post("/api/blacklist", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { partnerCode, reason } = req.body;
      
      if (!partnerCode) {
        return res.status(400).json({ message: "Partner code is required" });
      }
      
      // Check if already blocked
      const isBlocked = await storage.isBlocked(userId, partnerCode);
      if (isBlocked) {
        return res.status(400).json({ message: "Partner is already blocked" });
      }
      
      const entry = await storage.addToBlacklist({
        ownerId: userId,
        blockedPartnerCode: partnerCode,
        reason,
      });
      
      res.json(entry);
    } catch (error) {
      console.error("Error adding to blacklist:", error);
      res.status(400).json({ message: "Failed to add to blacklist" });
    }
  });

  app.delete("/api/blacklist/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.removeFromBlacklist(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from blacklist:", error);
      res.status(400).json({ message: "Failed to remove from blacklist" });
    }
  });

  // Session Reviews
  app.get("/api/reviews", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const reviews = await storage.getReviewsByUser(userId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.get("/api/reviews/session/:sessionId", isAuthenticated, async (req: any, res) => {
    try {
      const review = await storage.getReviewBySession(req.params.sessionId);
      res.json(review || null);
    } catch (error) {
      console.error("Error fetching review:", error);
      res.status(500).json({ message: "Failed to fetch review" });
    }
  });

  app.post("/api/reviews", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { sessionId, rating, title, body, reviewerRole } = req.body;
      
      if (!sessionId || !rating) {
        return res.status(400).json({ message: "Session ID and rating are required" });
      }
      
      // Verify session ownership
      const session = await storage.getDateSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      if (session.patronId !== userId && session.recipientId !== userId) {
        return res.status(403).json({ message: "Not authorized to review this session" });
      }
      
      // Check if review already exists
      const existingReview = await storage.getReviewBySession(sessionId);
      if (existingReview) {
        return res.status(400).json({ message: "Review already exists for this session" });
      }
      
      const review = await storage.createReview({
        sessionId,
        reviewerId: userId,
        reviewerRole: reviewerRole || (session.patronId === userId ? "patron" : "recipient"),
        rating,
        title,
        body,
      });
      
      res.json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(400).json({ message: "Failed to create review" });
    }
  });

  app.patch("/api/reviews/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { rating, title, body } = req.body;
      const review = await storage.updateReview(req.params.id, { rating, title, body });
      res.json(review);
    } catch (error) {
      console.error("Error updating review:", error);
      res.status(400).json({ message: "Failed to update review" });
    }
  });

  // SOS Taxi Request (emergency taxi for recipients)
  app.post("/api/sos-taxi", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { destinationAddress } = req.body;
      
      // Get recipient profile for address
      const profile = await storage.getRecipientProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "Recipient profile not found" });
      }
      
      const pickupAddress = profile.preferredDeliveryAddress === "work"
        ? `${profile.workStreet || ''} ${profile.workBuilding || ''}`
        : `${profile.homeStreet || ''} ${profile.homeBuilding || ''}`;
      const pickupCity = profile.preferredDeliveryAddress === "work"
        ? profile.workCity
        : profile.homeCity;
      
      const sosRequest = await storage.createSosTaxiRequest({
        recipientId: userId,
        status: "requested",
        pickupAddress: pickupAddress.trim() || null,
        pickupCity,
        destinationAddress,
      });
      
      res.json(sosRequest);
    } catch (error) {
      console.error("Error creating SOS taxi request:", error);
      res.status(400).json({ message: "Failed to create SOS taxi request" });
    }
  });

  app.get("/api/sos-taxi", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const requests = await storage.getSosTaxiRequests(userId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching SOS taxi requests:", error);
      res.status(500).json({ message: "Failed to fetch SOS taxi requests" });
    }
  });

  // Upcoming Session (for countdown widget)
  app.get("/api/upcoming-session", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const role = (req.query.role as 'patron' | 'recipient') || 'recipient';
      
      const session = await storage.getUpcomingSession(userId, role);
      res.json(session || null);
    } catch (error) {
      console.error("Error fetching upcoming session:", error);
      res.status(500).json({ message: "Failed to fetch upcoming session" });
    }
  });

  // Partner Application - Send to Telegram
  app.post("/api/partner-application", async (req, res) => {
    try {
      const { 
        contactName, 
        email, 
        phone, 
        telegram, 
        businessDescription, 
        category, 
        whyPartner, 
        uniqueValue 
      } = req.body;

      // Validate required fields
      if (!contactName || !email || !businessDescription || !category) {
        return res.status(400).json({ message: "Заполните обязательные поля" });
      }

      const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
      const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

      if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
        console.error("Telegram credentials not configured");
        return res.status(500).json({ message: "Ошибка конфигурации" });
      }

      // Format message for Telegram
      const message = `
🤝 *НОВАЯ ЗАЯВКА НА ПАРТНЁРСТВО*

👤 *Контактное лицо:* ${contactName}
📧 *Email:* ${email}
📱 *Телефон:* ${phone || 'Не указан'}
💬 *Telegram:* ${telegram || 'Не указан'}

📂 *Категория:* ${category}
📝 *О бизнесе:*
${businessDescription}

❓ *Почему хотят стать партнёром:*
${whyPartner || 'Не указано'}

✨ *Уникальное предложение:*
${uniqueValue || 'Не указано'}

📅 *Дата заявки:* ${new Date().toLocaleString('ru-RU')}
      `.trim();

      // Send to Telegram
      const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
      const response = await fetch(telegramUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: 'Markdown'
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error("Telegram API error:", errorData);
        return res.status(500).json({ message: "Ошибка отправки в Telegram" });
      }

      res.json({ success: true, message: "Заявка успешно отправлена" });
    } catch (error) {
      console.error("Error sending partner application:", error);
      res.status(500).json({ message: "Ошибка при отправке заявки" });
    }
  });

  // ==================== NOTIFICATION PREFERENCES API ====================

  // Get user's notification preferences
  app.get("/api/notification-preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const preferences = await notificationService.getNotificationPreferences(userId);
      
      // Also get global pause status
      const userProfile = await storage.getProfile(userId);
      
      res.json({
        preferences,
        isPaused: userProfile?.notificationsPaused ?? false,
        pausedAt: userProfile?.notificationsPausedAt
      });
    } catch (error) {
      console.error("Error fetching notification preferences:", error);
      res.status(500).json({ message: "Failed to fetch notification preferences" });
    }
  });

  // Update notification preferences for specific event type
  app.patch("/api/notification-preferences/:eventType", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const eventType = req.params.eventType as NotificationEventType;
      const { telegram } = req.body;
      
      await notificationService.updateNotificationPreference(userId, eventType, telegram ?? true);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating notification preference:", error);
      res.status(500).json({ message: "Failed to update notification preference" });
    }
  });

  // Bulk update all notification preferences
  app.put("/api/notification-preferences", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { preferences } = req.body;
      
      if (!Array.isArray(preferences)) {
        return res.status(400).json({ message: "preferences must be an array" });
      }
      
      await notificationService.setAllPreferences(userId, preferences);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating notification preferences:", error);
      res.status(500).json({ message: "Failed to update notification preferences" });
    }
  });

  // Pause/unpause all notifications
  app.post("/api/notification-preferences/pause", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { paused } = req.body;
      
      await notificationService.pauseNotifications(userId, paused === true);
      
      res.json({ success: true, paused });
    } catch (error) {
      console.error("Error pausing notifications:", error);
      res.status(500).json({ message: "Failed to pause notifications" });
    }
  });

  // Get notification history
  app.get("/api/notification-history", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const history = await notificationService.getNotificationHistory(userId, limit);
      
      res.json(history);
    } catch (error) {
      console.error("Error fetching notification history:", error);
      res.status(500).json({ message: "Failed to fetch notification history" });
    }
  });

  // ========================================
  // ADMIN PANEL ENDPOINTS
  // ========================================

  // Middleware to check admin status
  const isAdmin = async (req: any, res: any, next: any) => {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const profile = await storage.getProfile(userId);
    if (!profile?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  };

  // Get all users (admin only)
  app.get("/api/admin/all-users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching all users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Get all orders (admin only)
  app.get("/api/admin/all-orders", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const orders = await storage.getAllDateSessions();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching all orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  // Update order status (admin only)
  app.patch("/api/admin/orders/:orderId/status", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { orderId } = req.params;
      const { status } = req.body;
      const validStatuses = ["draft", "pending_payment", "paid", "preparing", "delivered", "completed", "cancelled"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      const updated = await storage.updateDateSessionStatus(orderId, status);
      res.json(updated);
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ message: "Failed to update order status" });
    }
  });

  // Get site content (admin only)
  app.get("/api/admin/site-content", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const content = await storage.getAllSiteContent();
      res.json(content);
    } catch (error) {
      console.error("Error fetching site content:", error);
      res.status(500).json({ message: "Failed to fetch site content" });
    }
  });

  // Get banners (admin only)
  app.get("/api/admin/banners", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const banners = await storage.getAllBanners();
      res.json(banners);
    } catch (error) {
      console.error("Error fetching banners:", error);
      res.status(500).json({ message: "Failed to fetch banners" });
    }
  });

  // Get scenarios (admin only)
  app.get("/api/admin/scenarios", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const scenarios = await storage.getAllScenarios();
      res.json(scenarios);
    } catch (error) {
      console.error("Error fetching scenarios:", error);
      res.status(500).json({ message: "Failed to fetch scenarios" });
    }
  });

  // Create scenario (admin only)
  app.post("/api/admin/scenarios", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const scenario = await storage.createScenario(req.body);
      res.json(scenario);
    } catch (error) {
      console.error("Error creating scenario:", error);
      res.status(500).json({ message: "Failed to create scenario" });
    }
  });

  // Update scenario (admin only)
  app.patch("/api/admin/scenarios/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const scenario = await storage.updateScenario(req.params.id, req.body);
      if (!scenario) {
        return res.status(404).json({ message: "Scenario not found" });
      }
      res.json(scenario);
    } catch (error) {
      console.error("Error updating scenario:", error);
      res.status(500).json({ message: "Failed to update scenario" });
    }
  });

  // Delete scenario (admin only)
  app.delete("/api/admin/scenarios/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteScenario(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting scenario:", error);
      res.status(500).json({ message: "Failed to delete scenario" });
    }
  });

  // Scenario Categories endpoints
  app.get("/api/admin/scenario-categories", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const categories = await storage.getAllScenarioCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching scenario categories:", error);
      res.status(500).json({ message: "Failed to fetch scenario categories" });
    }
  });

  app.post("/api/admin/scenario-categories", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const category = await storage.createScenarioCategory(req.body);
      res.json(category);
    } catch (error) {
      console.error("Error creating scenario category:", error);
      res.status(500).json({ message: "Failed to create scenario category" });
    }
  });

  app.patch("/api/admin/scenario-categories/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const category = await storage.updateScenarioCategory(req.params.id, req.body);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error updating scenario category:", error);
      res.status(500).json({ message: "Failed to update scenario category" });
    }
  });

  app.delete("/api/admin/scenario-categories/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteScenarioCategory(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting scenario category:", error);
      res.status(500).json({ message: "Failed to delete scenario category" });
    }
  });

  // Boxes (Date Templates) endpoints - admin only
  app.get("/api/admin/boxes", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const boxes = await storage.getDateTemplates();
      res.json(boxes);
    } catch (error) {
      console.error("Error fetching boxes:", error);
      res.status(500).json({ message: "Failed to fetch boxes" });
    }
  });

  app.post("/api/admin/boxes", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const box = await storage.createDateTemplate(req.body);
      res.json(box);
    } catch (error) {
      console.error("Error creating box:", error);
      res.status(500).json({ message: "Failed to create box" });
    }
  });

  app.patch("/api/admin/boxes/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const box = await storage.updateDateTemplate(req.params.id, req.body);
      if (!box) {
        return res.status(404).json({ message: "Box not found" });
      }
      res.json(box);
    } catch (error) {
      console.error("Error updating box:", error);
      res.status(500).json({ message: "Failed to update box" });
    }
  });

  app.delete("/api/admin/boxes/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteDateTemplate(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting box:", error);
      res.status(500).json({ message: "Failed to delete box" });
    }
  });

  // Partners endpoints - admin only
  app.get("/api/admin/partners", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const partners = await storage.getAllPartners();
      res.json(partners);
    } catch (error) {
      console.error("Error fetching partners:", error);
      res.status(500).json({ message: "Failed to fetch partners" });
    }
  });

  app.post("/api/admin/partners", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const partner = await storage.createPartner(req.body);
      res.json(partner);
    } catch (error) {
      console.error("Error creating partner:", error);
      res.status(500).json({ message: "Failed to create partner" });
    }
  });

  app.patch("/api/admin/partners/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const partner = await storage.updatePartner(req.params.id, req.body);
      if (!partner) {
        return res.status(404).json({ message: "Partner not found" });
      }
      res.json(partner);
    } catch (error) {
      console.error("Error updating partner:", error);
      res.status(500).json({ message: "Failed to update partner" });
    }
  });

  app.delete("/api/admin/partners/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deletePartner(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting partner:", error);
      res.status(500).json({ message: "Failed to delete partner" });
    }
  });

  // Products (Experience Options) - Admin CRUD
  app.get("/api/admin/products", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const products = await storage.getAllExperienceOptions();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.post("/api/admin/products", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const product = await storage.createExperienceOption(req.body);
      res.json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.patch("/api/admin/products/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const product = await storage.updateExperienceOption(req.params.id, req.body);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/admin/products/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      await storage.deleteExperienceOption(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Get stories (admin only)
  app.get("/api/admin/stories", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stories = await storage.getAllPublishedStories();
      res.json(stories);
    } catch (error) {
      console.error("Error fetching stories:", error);
      res.status(500).json({ message: "Failed to fetch stories" });
    }
  });

  // Get support tickets (admin only)
  app.get("/api/admin/support-tickets", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const tickets = await storage.getAllSupportTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching support tickets:", error);
      res.status(500).json({ message: "Failed to fetch support tickets" });
    }
  });

  // Create user (admin only)
  app.post("/api/admin/create-user", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { email, phone, firstName, lastName, gender, birthDate } = req.body;
      
      if (!email || !phone) {
        return res.status(400).json({ message: "Email и телефон обязательны" });
      }

      // Check if user with this email already exists
      const existingUser = await storage.getProfileByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Пользователь с таким email уже существует" });
      }

      // Generate a unique userId for the new user
      const newUserId = `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create user profile
      const userProfile = await storage.createProfile({
        userId: newUserId,
        role: gender === "male" ? "patron" : "recipient",
        gender: gender || "female",
        firstName: firstName || null,
        lastName: lastName || null,
        email: email,
        phone: phone,
        birthDate: birthDate ? new Date(birthDate) : null,
        profileCompleted: true,
        isAdmin: false,
        isActive: true,
      });

      // Create corresponding profile based on gender
      if (gender === "male") {
        await storage.createPatronProfile({ userId: newUserId });
      } else {
        await storage.createRecipientProfile({ userId: newUserId }, email, phone);
      }

      console.log(`Admin created new user: ${email}`);
      res.json(userProfile);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // ============================================
  // Partner Cabinet (Партнерская) Routes
  // ============================================
  
  // Middleware to check if user is partner or admin
  const isPartnerOrAdmin = async (req: any, res: any, next: any) => {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const profile = await storage.getProfile(userId);
    if (!profile?.isPartner && !profile?.isAdmin) {
      return res.status(403).json({ message: "Access denied. Partner status required." });
    }
    next();
  };

  // Get partner stats
  app.get("/api/partner/stats", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getPartnerStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching partner stats:", error);
      res.status(500).json({ message: "Failed to fetch partner stats" });
    }
  });

  // Get partner shop profile
  app.get("/api/partner/profile", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getPartnerShopProfile(userId);
      res.json(profile || null);
    } catch (error) {
      console.error("Error fetching partner profile:", error);
      res.status(500).json({ message: "Failed to fetch partner profile" });
    }
  });

  // Create/Update partner shop profile
  app.post("/api/partner/profile", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userProfile = await storage.getProfile(userId);
      
      // Filter out admin-only fields that partners cannot modify
      const { commissionRate, isVerified, ...safeFields } = req.body;
      
      // Allow admin to modify all fields, partners only safe fields
      const dataToSave = userProfile?.isAdmin 
        ? req.body 
        : safeFields;
      
      const existingProfile = await storage.getPartnerShopProfile(userId);
      
      if (existingProfile) {
        const updated = await storage.updatePartnerShopProfile(userId, dataToSave);
        res.json(updated);
      } else {
        const created = await storage.createPartnerShopProfile({ 
          ...dataToSave, 
          userId,
          shopName: dataToSave.shopName || "Новый магазин"
        });
        res.json(created);
      }
    } catch (error) {
      console.error("Error saving partner profile:", error);
      res.status(500).json({ message: "Failed to save partner profile" });
    }
  });

  // Get partner orders
  app.get("/api/partner/orders", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const status = req.query.status as string | undefined;
      const orders = await storage.getPartnerOrders(userId, status);
      res.json(orders);
    } catch (error) {
      console.error("Error fetching partner orders:", error);
      res.status(500).json({ message: "Failed to fetch partner orders" });
    }
  });

  // Get single partner order
  app.get("/api/partner/orders/:id", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const order = await storage.getPartnerOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      // Verify order belongs to this partner
      const userId = req.user.claims.sub;
      if (order.partnerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error fetching partner order:", error);
      res.status(500).json({ message: "Failed to fetch partner order" });
    }
  });

  // Update partner order status
  app.patch("/api/partner/orders/:id", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const order = await storage.getPartnerOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      // Verify order belongs to this partner
      const userId = req.user.claims.sub;
      if (order.partnerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const updated = await storage.updatePartnerOrder(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Error updating partner order:", error);
      res.status(500).json({ message: "Failed to update partner order" });
    }
  });

  // Get partner finance transactions
  app.get("/api/partner/finance", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getPartnerFinanceTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching partner finance:", error);
      res.status(500).json({ message: "Failed to fetch partner finance" });
    }
  });

  // Get partner balance
  app.get("/api/partner/balance", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const balance = await storage.getPartnerBalance(userId);
      res.json(balance);
    } catch (error) {
      console.error("Error fetching partner balance:", error);
      res.status(500).json({ message: "Failed to fetch partner balance" });
    }
  });

  // Get partner reviews
  app.get("/api/partner/reviews", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const reviews = await storage.getPartnerProductReviews(userId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching partner reviews:", error);
      res.status(500).json({ message: "Failed to fetch partner reviews" });
    }
  });

  // Respond to review
  app.post("/api/partner/reviews/:id/respond", isAuthenticated, isPartnerOrAdmin, async (req: any, res) => {
    try {
      const { response } = req.body;
      const updated = await storage.respondToReview(req.params.id, response);
      if (!updated) {
        return res.status(404).json({ message: "Review not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error responding to review:", error);
      res.status(500).json({ message: "Failed to respond to review" });
    }
  });

  // Admin: Set user partner status
  app.post("/api/admin/set-partner-status", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { userId, isPartner } = req.body;
      if (!userId || typeof isPartner !== "boolean") {
        return res.status(400).json({ message: "userId and isPartner required" });
      }
      const updated = await storage.setPartnerStatus(userId, isPartner);
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error setting partner status:", error);
      res.status(500).json({ message: "Failed to set partner status" });
    }
  });

  // Admin: Get all partner users
  app.get("/api/admin/partner-users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const partners = await storage.getAllPartnerUsers();
      res.json(partners);
    } catch (error) {
      console.error("Error fetching partner users:", error);
      res.status(500).json({ message: "Failed to fetch partner users" });
    }
  });

  return httpServer;
}
