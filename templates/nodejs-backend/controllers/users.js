function createUserController({ User }) {
  return {
    async getCurrentUser(req, res, next) {
      try {
        if (!User) {
          return res.status(503).json({ error: "User service is not configured." });
        }

        const user = await User.findByPk(req.userData.userId, {
          attributes: ["id", "email", "role", "createdAt", "updatedAt"],
        });

        if (!user) return res.status(404).json({ error: "User not found." });

        return res.status(200).json({
          data: {
            id: user.id,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          },
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = { createUserController };
