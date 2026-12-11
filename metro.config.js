// Metro config for Expo. Production/export minifies JS (Hermes bytecode in native builds),
// which raises the cost of casual reverse engineering — it does not make the app un-copyable.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

module.exports = config;
