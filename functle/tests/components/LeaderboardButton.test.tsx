import { fireEvent, render, screen } from "@testing-library/react";
import LeaderboardButton from "@/components/LeaderboardButton";
import { loadLeaderboard } from "@/app/game/actions";

jest.mock("@/app/game/actions", () => ({ loadLeaderboard: jest.fn() }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = jest.fn();
});

test("loads and displays leaderboard rows for the puzzle", async () => {
  jest.mocked(loadLeaderboard).mockResolvedValue([
    { rank: 1, username: "player", distance: 42.135, tries: 2 },
  ]);
  render(<LeaderboardButton puzzleId={7} />);
  fireEvent.click(screen.getByRole("button", { name: "Leaderboard" }));
  expect(loadLeaderboard).toHaveBeenCalledWith(7);
  // jsdom's showModal mock does not expose dialog contents to role queries.
  expect(await screen.findByText("player")).toBeInTheDocument();
  expect(screen.getByText("42.13")).toBeInTheDocument();
});

test("shows a load failure", async () => {
  jest.mocked(loadLeaderboard).mockRejectedValue(new Error("Database unavailable"));
  render(<LeaderboardButton puzzleId={7} />);
  fireEvent.click(screen.getByRole("button", { name: "Leaderboard" }));
  expect(await screen.findByText("Couldn't load the leaderboard.")).toBeInTheDocument();
});
