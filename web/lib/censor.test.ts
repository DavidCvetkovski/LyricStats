import { describe, expect, it } from "vitest";
import { censor } from "./censor";

describe("censor", () => {
  it("stars slurs inside words and lines, leaves swearing and lookalikes alone", () => {
    expect(censor("nigga")).toBe("n***a");
    expect(censor("All my niggas, yeah")).toBe("All my n****s, yeah");
    expect(censor("fuck that")).toBe("fuck that");
    expect(censor("spice girls, chinking glass")).toBe("spice girls, chinking glass");
  });
});
