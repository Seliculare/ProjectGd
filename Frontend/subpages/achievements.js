import { list, players, comments } from "../data.js";
import { playerPoints } from "./points.js";

export const achievements = [
  {
    name: "First steps",
    img: "achievements/record.svg",
    description: "First record accepted!"
  },
  {
    name: "Getting started",
    img: "achievements/sword-bronze.svg",
    description: "10 levels complete!"
  },
  {
    name: "Dedicated player",
    img: "achievements/sword-silver.svg",
    description: "25 levels complete!"
  },
  {
    name: "Rising star",
    img: "achievements/sword-gold.svg",
    description: "50 levels complete!"
  },
  {
    name: "Top contender",
    img: "achievements/top.svg",
    description: "Top 10 level complete!"
  },
  {
    name: "Productivity day",
    img: "achievements/fire.svg",
    description: "2 levels in one day!"
  },
  {
    name: "On fire!",
    img: "achievements/fire.svg",
    description: "3 levels in one day!"
  },
  {
    name: "Weekly regular",
    img: "achievements/calendar-bronze.svg",
    description: "Top 50 in weekly ranking!"
  },
  {
    name: "Weekly master",
    img: "achievements/calendar-silver.svg",
    description: "Top 25 in weekly ranking!"
  },
  {
    name: "Weekly legend",
    img: "achievements/calendar-gold.svg",
    description: "Top 10 in weekly ranking!"
  },
   {
    name: "Elite player",
    img: "achievements/star.svg",
    description: "Top 50 in overall ranking!"
  },
   {
    name: "Among the best",
    img: "achievements/legend.svg",
    description: "Top 10 in overall ranking!"
  },
  {
    name: "The champion",
    img: "achievements/crown.svg",
    description: "Top 1 in overall ranking!"
  },
  {
    name: "Active voice",
    img: "achievements/comment-bronze.svg",
    description: "Left 15 comments!"
  },
  {
    name: "Helpful contributor",
    img: "achievements/comment-silver.svg",
    description: "Gained 15 comment likes!"
  },
  {
    name: "Trusted voice",
    img: "achievements/comment-gold.svg",
    description: "Gained 50 comment likes!"
  },
  {
    name: "The champion",
    img: "achievements/original.svg",
    description: "Top 1 level complete!"
  },
  {
    name: "Weekly streak",
    img: "achievements/daily.svg",
    description: "Active 30 days in a row!"
  }
];
export function achievementCheck(checkedPlayer) {
  const achievementsTotal = [];
  const totalCompletions = checkedPlayer.complete.filter(
    completion => completion.type === "demon"
  ).length;
  // 0, 1, 2, 3 total completions
  const completionsThreshold = [1, 10, 25, 50];
  completionsThreshold.forEach((threshold, index) => {
    if(threshold <= totalCompletions) {
      achievementsTotal.push(index);
    }
  });
  //4, 16 hardest ranking
  const hardestThreshold = [{hardest: 0, achievement: 4}, {hardest: 9, achievement: 16}];
  const hardestIndex = list.findIndex(level => checkedPlayer.complete.some(completion => completion.name === level.name));
  if(hardestIndex !== -1) {
    hardestThreshold.forEach(element => {
      if(element.hardest <= hardestIndex) {
        achievementsTotal.push(element.achievement);
      }
    });
  }
  //5, 6 completions in one day
  const sameDayAchievements = [{total: 2, achievement: 5}, {total: 3, achievement: 6}];
  const sameDay = new Map();
  checkedPlayer.complete.forEach(completion => {
    const dateDay = completion.date.split("T")[0];
    sameDay.set(dateDay, (sameDay.get(dateDay) || 0) + 1);
  });
  const maxSameDay = Math.max(0, ...sameDay.values());
  sameDayAchievements.forEach(achievement => {
    if(maxSameDay >= achievement.total) {
      achievementsTotal.push(achievement.achievement);
    }
  });
  //7, 8, 9 weekly ranking non existent
  //10, 11, 12 overall ranking
  const rankAchievements = [{achievement: 10, rank: 50}, {achievement: 11, rank: 10}, {achievement: 12, rank: 1}];
  const playersByPoints = players.map(player => {
    const points = playerPoints(player, "all");
    return {name: player.name, points: points};
  });
  playersByPoints.sort((a, b) => b.points - a. points);
  const meRank = playersByPoints.findIndex(player => player.name === checkedPlayer.name);
  rankAchievements.forEach(item => {
    if(players.length > item.rank && meRank + 1 <= item.rank && meRank !== -1) {
      achievementsTotal.push(item.achievement);
    }
  });
  //13 total comments
  const commentAchievement = {achievement: 13, comments: 15};
  const playerComments = comments
  .filter(comment => comment.name === checkedPlayer.name)
  .map(comment => comment.likes)
  if (playerComments.length >= commentAchievement.comments) {
    achievementsTotal.push(commentAchievement.achievement);
  }
  //14, 15 Likes on
  const likesAchievements = [{achievement: 14, likes: 15}, {achievement: 15, likes: 50}];
  const maxLikes = Math.max(0, ...playerComments);
  likesAchievements.forEach(achievement => {
    if(maxLikes >= achievement.likes) {
      achievementsTotal.push(achievement.achievement);
    }
  });
  //17 active 30 days in a row
  //Comparsion
  achievementsTotal.map(index => {
    const achievement = achievements[index];
    const unlockedAchievement = checkedPlayer.achievements.some(item => item.name === achievement.name);
    if (!unlockedAchievement) {
      checkedPlayer.achievements.push({
        name: achievement.name,
        date: new Date().toISOString()
      });
    }
  });
}