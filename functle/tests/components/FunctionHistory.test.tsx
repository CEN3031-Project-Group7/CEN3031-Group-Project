import { render, screen } from "@testing-library/react";
import FunctionHistory from "@/components/FunctionHistory";

test("shows the minimal list with expression validity", () => {
  render(<FunctionHistory entries={[
    { expression: "x^2", valid: true, success: true, distance: 1.47894 },
    { expression: "x", valid: true, success: false, distance: null },
    { expression: "x +", valid: false, success: false, distance: null },
  ]} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
  expect(screen.getAllByRole("img", { name: "Successful function" })).toHaveLength(1);
  expect(screen.getByText("f(x) = x^2")).toBeInTheDocument();
  expect(screen.getByText(/1.48 units/)).toBeInTheDocument();
  expect(screen.getByText("Invalid expression")).toBeInTheDocument();
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});
