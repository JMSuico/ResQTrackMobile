import { FC, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import {
  buildSignOutScript,
  isAllowedMobileWebViewUrl,
  isAuthenticatedPortalRoute,
  MOBILE_WEBVIEW_INJECTED_JS
} from './mobilePortalGuard';

export interface PortalFrameProps {
  signInUrl: string;
  allowedOrigin: string;
  sessionNonce: number;
  clearStorageOnLoad: boolean;
  isLoading: boolean;
  loadError: string | null;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (errorMessage: string | null) => void;
  onAuthRouteChange: (isAuthenticated: boolean) => void;
  onRetry: () => void;
}

export const NativeWebViewFrame: FC<PortalFrameProps> = ({
  signInUrl,
  allowedOrigin,
  sessionNonce,
  clearStorageOnLoad,
  isLoading,
  loadError,
  onLoadingChange,
  onErrorChange,
  onAuthRouteChange,
  onRetry
}) => {
  const injectedBeforeLoad = useMemo(
    () => (clearStorageOnLoad ? buildSignOutScript(signInUrl) : MOBILE_WEBVIEW_INJECTED_JS),
    [clearStorageOnLoad, signInUrl]
  );

  return (
    <View style={styles.wrapper}>
      <WebView
        key={`${signInUrl}#${sessionNonce}`}
        source={{ uri: signInUrl }}
        javaScriptEnabled
        domStorageEnabled
        geolocationEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grant"
        allowFileAccess
        injectedJavaScriptBeforeContentLoaded={injectedBeforeLoad}
        injectedJavaScript={MOBILE_WEBVIEW_INJECTED_JS}
        onShouldStartLoadWithRequest={(req) => {
          const allowed = isAllowedMobileWebViewUrl(req.url, allowedOrigin);
          if (!allowed) {
            onAuthRouteChange(false);
          }
          return allowed;
        }}
        onNavigationStateChange={(navState) => {
          if (navState.url) {
            onAuthRouteChange(isAuthenticatedPortalRoute(navState.url));
          }
        }}
        onLoadProgress={({ nativeEvent }) => {
          if (nativeEvent.progress >= 0.55) {
            onLoadingChange(false);
          }
        }}
        onMessage={(event) => {
          try {
            const parsed = JSON.parse(event.nativeEvent.data) as { type?: string; href?: string };
            if (parsed.type === 'ROUTE_SYNC' && typeof parsed.href === 'string') {
              onLoadingChange(false);
              onAuthRouteChange(isAuthenticatedPortalRoute(parsed.href));
            }
          } catch {
            // Ignore unrelated WebView postMessage payloads.
          }
        }}
        onLoadStart={() => {
          onErrorChange(null);
          onLoadingChange(true);
        }}
        onLoadEnd={() => onLoadingChange(false)}
        onError={(syntheticEvent) => {
          onLoadingChange(false);
          onErrorChange(syntheticEvent.nativeEvent.description || 'Unable to reach ResQTrack server.');
        }}
      />

      {isLoading && !loadError && (
        <View style={styles.loadingPill} pointerEvents="none">
          <ActivityIndicator size="small" color="#670626" />
          <Text style={styles.statusText}>Connecting to ResQTrack...</Text>
        </View>
      )}

      {loadError && (
        <View style={styles.overlay}>
          <Text style={styles.errorTitle}>Connection Unreachable</Text>
          <Text style={styles.errorDetail}>{loadError}</Text>
          <Text style={styles.urlHint}>Target: {signInUrl}</Text>
          <Pressable style={styles.retryButton} onPress={onRetry}>
            <Text style={styles.retryButtonText}>Retry Connection</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F7F1EA'
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#F7F1EA',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10
  },
  loadingPill: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#D8C1B5',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    elevation: 4
  },
  statusText: {
    color: '#670626',
    fontSize: 13,
    fontWeight: '700'
  },
  errorTitle: {
    color: '#991B1B',
    fontSize: 17,
    fontWeight: '800'
  },
  errorDetail: {
    color: '#3B1722',
    fontSize: 13,
    textAlign: 'center'
  },
  urlHint: {
    color: '#7A4E59',
    fontSize: 12,
    textAlign: 'center'
  },
  retryButton: {
    marginTop: 8,
    backgroundColor: '#670626',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10
  },
  retryButtonText: {
    color: '#FFFBF7',
    fontWeight: '700',
    fontSize: 13
  }
});
