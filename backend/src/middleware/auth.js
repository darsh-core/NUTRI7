const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = { id: 1, name: 'Nutri7 User' };
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'nutri7_super_secret_jwt_key_2026');
    req.user = decoded;
    next();
  } catch (err) {
    req.user = { id: 1, name: 'Nutri7 User' };
    next();
  }
};

module.exports = authMiddleware;

