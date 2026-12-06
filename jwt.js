export const jwtConfig = {
  secret: process.env.JWT_SECRET || 'childcarebridge-secret',
  expiresIn: '7d'
};
