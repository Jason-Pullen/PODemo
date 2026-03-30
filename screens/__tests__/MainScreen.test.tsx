import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";
import MainScreen from "../MainScreen";
import { useCurrencyState } from "../../context/currencyRatesContext";

jest.mock("expo-image", () => ({ Image: "Image" }));

jest.mock("../../context/currencyRatesContext", () => ({
  useCurrencyState: jest.fn(),
}));

const mockUseCurrencyState = useCurrencyState as jest.Mock;
const mockSetStoreCurrencyPairString = jest.fn();

const mockCurrencyRates = {
  GBP: {
    USD: { rate: 1.4638436, name: "US Dollar", symbol: "$" },
    EUR: { rate: 1.1661482, name: "Euro", symbol: "€" },
    JPY: { rate: 191.63238, name: "Japanese Yen", symbol: "¥" },
  },
  USD: {
    GBP: { rate: 0.6831234, name: "British Pound", symbol: "£" },
    EUR: { rate: 0.7966472, name: "Euro", symbol: "€" },
    JPY: { rate: 130.8963, name: "Japanese Yen", symbol: "¥" },
  },
  JPY: {
    GBP: { rate: 0.0052183, name: "British Pound", symbol: "£" },
    USD: { rate: 0.0076394, name: "US Dollar", symbol: "$" },
    EUR: { rate: 0.0060851, name: "Euro", symbol: "€" },
  },
};

const setupMock = (pairString = "GBP-USD", rates = mockCurrencyRates) => {
  mockUseCurrencyState.mockReturnValue({
    currencyRates: rates,
    currencyPairString: pairString,
    setStoreCurrencyPairString: mockSetStoreCurrencyPairString,
  });
};

describe("MainScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMock();
  });

  it("renders the from and to currency selectors with default pair", () => {
    render(<MainScreen />);

    expect(screen.getByText("Swap From")).toBeOnTheScreen();
    expect(screen.getByText("To")).toBeOnTheScreen();
    expect(screen.getByLabelText("Select currency to swap from")).toBeOnTheScreen();
    expect(screen.getByLabelText("Select currency to swap to")).toBeOnTheScreen();
  });

  it("displays the exchange rate for the selected currency pair", () => {
    render(<MainScreen />);

    const expectedRate = mockCurrencyRates.GBP.USD.rate.toFixed(4);
    expect(screen.getByText(new RegExp(expectedRate))).toBeOnTheScreen();
  });

  it("converts a from-amount to the correct to-amount", () => {
    render(<MainScreen />);

    const fromInput = screen.getByLabelText(/swap from amount/);
    fireEvent.changeText(fromInput, "100");

    const toInput = screen.getByLabelText(/swap to amount/);
    const expected = (100 * mockCurrencyRates.GBP.USD.rate).toFixed(2);
    expect(toInput.props.value).toBe(expected);
  });

  it("converts a to-amount back to the correct from-amount", () => {
    render(<MainScreen />);

    const toInput = screen.getByLabelText(/swap to amount/);
    fireEvent.changeText(toInput, "100");

    const fromInput = screen.getByLabelText(/swap from amount/);
    const expected = (100 / mockCurrencyRates.GBP.USD.rate).toFixed(2);
    expect(fromInput.props.value).toBe(expected);
  });

  it("formats JPY values without decimal places", () => {
    setupMock("GBP-JPY");
    render(<MainScreen />);

    const fromInput = screen.getByLabelText(/swap from amount/);
    fireEvent.changeText(fromInput, "1");

    const toInput = screen.getByLabelText(/swap to amount/);
    const expected = (1 * mockCurrencyRates.GBP.JPY.rate).toFixed(0);
    expect(toInput.props.value).toBe(expected);
  });

  it("shows error modal when selecting the same currency as the opposing side", () => {
    render(<MainScreen />);

    fireEvent.press(screen.getByLabelText("Select currency to swap from"));
    // USD only appears in the from dropdown (GBP rates), not in the to dropdown's own rates
    fireEvent.press(screen.getByLabelText("Currency US Dollar"));

    expect(screen.getByText("Invalid currency pair.")).toBeVisible();
    expect(
      screen.getByText(/You cannot select the same currency/)
    ).toBeVisible();
  });

  it("closes the dropdown when showing the error modal", () => {
    render(<MainScreen />);

    fireEvent.press(screen.getByLabelText("Select currency to swap from"));

    const selectCurrencyLabels = screen.getAllByLabelText("Select currency");
    expect(selectCurrencyLabels[0]).toBeVisible();

    fireEvent.press(screen.getByLabelText("Currency US Dollar"));

    expect(screen.getByText("Invalid currency pair.")).toBeVisible();
  });

  it("dismisses the error modal when close button is pressed", () => {
    render(<MainScreen />);

    fireEvent.press(screen.getByLabelText("Select currency to swap from"));
    fireEvent.press(screen.getByLabelText("Currency US Dollar"));
    expect(screen.getByText("Invalid currency pair.")).toBeVisible();

    const closeButtons = screen.getAllByText("X");
    const errorCloseButton = closeButtons[closeButtons.length - 1];
    fireEvent.press(errorCloseButton);

    expect(screen.queryByText("Invalid currency pair.")).not.toBeOnTheScreen();
  });

  it("calls setStoreCurrencyPairString with the updated pair on valid from-selection", () => {
    render(<MainScreen />);

    fireEvent.press(screen.getByLabelText("Select currency to swap from"));

    // EUR appears in both dropdowns; the from dropdown is rendered first in the tree
    const euroOptions = screen.getAllByLabelText("Currency Euro");
    fireEvent.press(euroOptions[0]);

    expect(mockSetStoreCurrencyPairString).toHaveBeenCalledWith("EUR-USD");
  });

  it("calls setStoreCurrencyPairString with the updated pair on valid to-selection", () => {
    render(<MainScreen />);

    fireEvent.press(screen.getByLabelText("Select currency to swap to"));

    const jpyOptions = screen.getAllByLabelText("Currency Japanese Yen");
    // Second occurrence belongs to the to dropdown
    fireEvent.press(jpyOptions[jpyOptions.length - 1]);

    expect(mockSetStoreCurrencyPairString).toHaveBeenCalledWith("GBP-JPY");
  });

  it("recalculates the to-value when the exchange rate changes", () => {
    const { rerender } = render(<MainScreen />);

    const fromInput = screen.getByLabelText(/swap from amount/);
    fireEvent.changeText(fromInput, "100");

    const initialExpected = (100 * mockCurrencyRates.GBP.USD.rate).toFixed(2);
    expect(screen.getByLabelText(/swap to amount/).props.value).toBe(initialExpected);

    const newRate = 1.5;
    const updatedRates = {
      ...mockCurrencyRates,
      GBP: {
        ...mockCurrencyRates.GBP,
        USD: { rate: newRate, name: "US Dollar", symbol: "$" },
      },
    };
    setupMock("GBP-USD", updatedRates);
    rerender(<MainScreen />);

    const updatedExpected = (100 * newRate).toFixed(2);
    expect(screen.getByLabelText(/swap to amount/).props.value).toBe(updatedExpected);
  });
});
