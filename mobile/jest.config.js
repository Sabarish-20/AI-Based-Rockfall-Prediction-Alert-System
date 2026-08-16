/** jest-expo ships its own transformIgnorePatterns tuned for the RN/Expo
 * package graph -- don't override it here, just add test-path excludes. */
module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '/.expo/', '__tests__/fixtures/'],
};
