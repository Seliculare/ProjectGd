import { list } from "../data.js";
export function getTheTime (time) {
  return Date.now() - time * 24 * 60 * 60 * 1000;
}
//How many points a level gives
export function calculatePoints(index) {
	return Math.round(250 * 0.93 ** index);
}
//How many points a player has
export function playerPoints(player, time){
  let points = 0;
  player.complete.forEach(completion => {
    const completionDate = new Date(completion.date).getTime();
    const checkedDate = time === "all" ? 0 : getTheTime(time);
    if(completion.type === "demon" && completionDate >= checkedDate) {
      const completionId = list.findIndex(level => level.name === completion.name);
      const adding = calculatePoints(completionId);
      points += adding;
    }
  });
  return points;
}