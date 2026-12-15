import { createElement, FC, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import type { PortalFrameProps } from './NativeWebViewFrame';

// Real browser responsive mobile preview wrapper (Expo Web / Metro browser target).
export const NativeWebViewFrame: FC<PortalFrameProps> = ({
  signInUrl,
  sessionNonce,
  onLoadingChange,
  onErrorChange
}) => {
  useEffect(() => {
    onErrorChange(null);
    onLoadingChange(false);
  }, [signInUrl, sessionNonce, onErrorChange, onLoadingChange]);

  return (
    <View style={styles.browserShell}>
      <View style={styles.mobileViewport}>
        {createElement('iframe', {
          key: `${signInUrl}#${sessionNonce}`,
          src: signInUrl,
          title: 'ResQTrack Responsive Mobile WebView',
          allow: 'camera; microphone; geolocation',
          style: {
            width: '100%',
            height: '100%',
            border: '0',
            backgroundColor: '#F7F1EA'
          }
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  browserShell: {
    flex: 1,
    backgroundColor: '#E9D9D0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8
  },
  mobileViewport: {
    width: '100%',
    maxWidth: 430,
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#670626',
    backgroundColor: '#F7F1EA'
  }
});
