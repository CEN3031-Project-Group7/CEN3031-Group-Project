import { render, screen } from "@testing-library/react";
import WinDialog from "@/components/WinDialog";

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = jest.fn();
});

test("opens only when a successful result arrives and can reopen for another result", () => {
  const { rerender } = render(<WinDialog result={null} />);
  expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
  rerender(<WinDialog result={{ expression: "x", distance: Math.SQRT2 }} />);
  expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1);
  expect(screen.getByText("1.41 units")).toBeInTheDocument();
  expect(screen.getByText("f(x) = x")).toBeInTheDocument();
  rerender(<WinDialog result={{ expression: "x", distance: Math.SQRT2 }} />);
  expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(2);
});
