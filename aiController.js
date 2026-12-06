export const runScreening = (req, res) => {
  res.json({ message: 'AI screening stub', result: { risk: 'low', score: 82 } });
};

export default { runScreening };
