import { HOUSES, type HouseName } from "@/data/houses";

const HOUSE_KEY = "tfb_house";
const NAME_KEY = "tfb_name";

export function readHouse(): HouseName | null {
    try {
        const v = localStorage.getItem(HOUSE_KEY);
        return HOUSES.some((h) => h.name === v) ? (v as HouseName) : null;
    } catch {
        return null;
    }
}

export function saveHouse(h: HouseName | null) {
    try {
        if (h) localStorage.setItem(HOUSE_KEY, h);
        else localStorage.removeItem(HOUSE_KEY);
    } catch {
        /* private mode */
    }
}

export function readName(): string {
    try {
        return localStorage.getItem(NAME_KEY) ?? "";
    } catch {
        return "";
    }
}

export function saveName(n: string) {
    try {
        localStorage.setItem(NAME_KEY, n.trim());
    } catch {
        /* private mode */
    }
}