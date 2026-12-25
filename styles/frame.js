// On a wide browser window the app is shown inside a phone frame. Sizes that depend on the
// "screen" come from here so they follow the frame and not the window.
import { Dimensions, Platform } from 'react-native';

const window = Dimensions.get('window');

export const PHONE_WIDTH = 390;
export const PHONE_HEIGHT = 844;
export const FRAMED = Platform.OS === 'web' && window.width > PHONE_WIDTH + 40;
export const SCREEN_WIDTH = FRAMED ? PHONE_WIDTH : window.width;
export const SCREEN_HEIGHT = FRAMED ? PHONE_HEIGHT : window.height;
