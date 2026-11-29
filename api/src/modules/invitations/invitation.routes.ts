import { Router } from 'express';
import { validateBody } from '../api-validation';
import { createInvitationSchema, acceptInvitationSchema } from './invitation.schemas';
import { Invitation } from './invitation.model';
import { authMiddleware } from '../auth/auth.middleware';

const invitationsRouter = Router();

// POST /api/v1/invitations - Create invitation (admin/teacher)
invitationsRouter.post(
  '/',
  authMiddleware('admin'), // Only admins can create invitations
  validateBody(createInvitationSchema),
  async (req, res, next) => {
    try {
      const { email, role, expiresIn } = req.body;
      const token = Math.random().toString(36).substring(2, 24) + Date.now().toString(36);
      const expiresAt = new Date(Date.now() + expiresIn * 1000);
      
      const invitation = new Invitation({
        email,
        role,
        token,
        expiresAt,
        invitedBy: req.auth?.id || 'system',
      });
      await invitation.save();
      
      // TODO: Send email with invitation link
      // TODO: Trigger onboarding flow
      
      res.status(201).json({
        data: {
          token,
          email,
          role,
          expiresAt,
          createdAt: invitation.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/invitations/accept - Accept invitation
invitationsRouter.post(
  '/accept',
  validateBody(acceptInvitationSchema),
  async (req, res, next) => {
    try {
      const { token } = req.body;
      
      const invitation = await Invitation.findOne({ token, expiresAt: { $gt: new Date() } });
      if (!invitation) {
        throw new Error('Invalid or expired invitation');
      }
      
      if (invitation.usedAt) {
        throw new Error('Invitation already used');
      }
      
      // Mark as used
      invitation.usedAt = new Date();
      await invitation.save();
      
      // Create user account
      // TODO: Hash password and create user properly
      const existingUser = await User.findOne({ email: invitation.email });
      if (existingUser) {
        // Login existing user
        res.status(200).json({
          data: {
            token: 'temp-token', // Will be replaced by real auth
            email: invitation.email,
            role: invitation.role,
          },
        });
      } else {
        // Create new user - minimal
        const newUser = new User({
          email: invitation.email,
          role: invitation.role,
          password: Math.random().toString(36).substring(2, 12), // Temporary
        });
        await newUser.save();
        
        res.status(201).json({
          data: {
            token: 'temp-token', // Will be replaced by real auth
            email: invitation.email,
            role: invitation.role,
          },
        });
      }
    } catch (err) {
      next(err);
    }
  }
);

export { invitationsRouter };
