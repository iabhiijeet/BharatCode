export const checkAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'You are not authorized to access this resource' });
  }
  return next();
};
