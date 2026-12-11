export type HouseName = "Gryffindor" | "Slytherin" | "Ravenclaw" | "Hufflepuff";

export interface House {
    name: HouseName;
    color: string;
    points: number; // mock until the House Cup backend exists
    video: string;
    trait: string;
    motto: string;
    blurb: string;
    brew: string;
}

export const HOUSES: House[] = [
    {
        name: "Gryffindor",
        color: "#c8372d",
        points: 4820,
        video: "/assets/videos/houses/gryffindor-reveal.mp4",
        trait: "Daring & Chivalry",
        motto: "Dare first, doubt later.",
        blurb: "You run toward the thing everyone else is backing away from. Bold, warm and a little reckless, you'd rather regret a leap than a hesitation.",
        brew: "Phoenix Ember Latte",
    },
    {
        name: "Slytherin",
        color: "#2f9a5c",
        points: 4690,
        video: "/assets/videos/houses/slytherin-reveal.mp4",
        trait: "Ambition & Cunning",
        motto: "Ambition is a craft.",
        blurb: "You see the board three moves ahead and you're patient enough to wait. Resourceful and driven, you turn awkward situations into advantages.",
        brew: "Polyjuice Matcha",
    },
    {
        name: "Ravenclaw",
        color: "#4f7bd8",
        points: 4510,
        video: "/assets/videos/houses/ravenclaw-reveal.mp4",
        trait: "Wit & Wisdom",
        motto: "Curiosity never closes.",
        blurb: "A question is a door and you can't leave one shut. You collect odd facts, clever ideas and quiet corners to think in.",
        brew: "Moonlit Hot Cocoa",
    },
    {
        name: "Hufflepuff",
        color: "#e0a526",
        points: 4380,
        video: "/assets/videos/houses/hufflepuff-reveal.mp4",
        trait: "Loyalty & Patience",
        motto: "Everyone gets a seat.",
        blurb: "You're the reason the table feels like home. Steady, generous and fiercely loyal, you do the unglamorous work that holds everything together.",
        brew: "The Forbidden Butterbeer",
    },
];

export const houseByName = (n: HouseName | null | undefined) =>
    HOUSES.find((h) => h.name === n) ?? null;