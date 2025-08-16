function requireRole(roles) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(403).json({ message: 'Forbidden: no user' });
    }
    if (Array.isArray(roles)) {
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Forbidden: insufficient role' });
      }
    } else {
      if (req.user.role !== roles) {
        return res.status(403).json({ message: 'Forbidden: insufficient role' });
      }
    }
    next();
  };
}

module.exports = { requireRole };
