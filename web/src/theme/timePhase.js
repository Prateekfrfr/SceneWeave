export const getTimeSegment = (date = new Date()) => {
  const hour = date.getHours();
  return Math.floor(hour / 3);
};
