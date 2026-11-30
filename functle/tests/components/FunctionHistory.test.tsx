import { render, screen } from "@testing-library/react";
import FunctionHistory from "@/components/FunctionHistory";

test("shows the minimal list with expression validity", () => {
  render(<FunctionHistory entries={[
    { expression: "x^2", valid: true },
    { expression: "x +", valid: false },
  ]} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByText("f(x) = x^2")).toBeInTheDocument();
  expect(screen.getByText("Invalid expression")).toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});
