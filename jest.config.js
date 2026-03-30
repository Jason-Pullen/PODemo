module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["./jest.setup.js"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|react-navigation|@react-navigation/.*|styled-components|react-native-svg)",
  ],
  moduleNameMapper: {
    "\\.svg$": "<rootDir>/__mocks__/fileMock.js",
  },
};
