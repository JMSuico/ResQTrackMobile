import { useEffect } from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Camera } from 'expo-camera';
import * as Location from 'expo-location';

// Replace with your Docker PC Wi-Fi IP (LAN browse), http://localhost:1998 (USB + adb reverse), or HTTPS tunnel URL
const PORTAL_URL = 'http://192.168.254.131:1998';

export default function App() {
  useEffect(() => {
    void Camera.requestCameraPermissionsAsync();
    void Location.requestForegroundPermissionsAsync();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <WebView
        source={{ uri: PORTAL_URL }}
        javaScriptEnabled
        domStorageEnabled
        geolocationEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grant"
        allowFileAccess
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F1EA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0
  }
});
