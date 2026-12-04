import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

export class SQLiteErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('SQLite initialization failed:', error, errorInfo);
  }

  handleReload = () => {
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload();
    } else {
      this.setState({ error: null });
    }
  };

  handleClearWebStorage = async () => {
    if (typeof window !== 'undefined') {
      try {
        if ('storage' in navigator && (navigator.storage as any)?.getDirectory) {
          const root = await (navigator.storage as any).getDirectory();
          // Clear entries from Origin Private File System (OPFS)
          for await (const name of (root as any).keys()) {
            await (root as any).removeEntry(name, { recursive: true });
          }
        }
        localStorage.clear();
        sessionStorage.clear();
      } catch (err) {
        console.warn('Failed to clear OPFS storage:', err);
      }
      window.location.reload();
    }
  };

  render() {
    const { error } = this.state;
    if (error) {
      const isLockError =
        error.name === 'NoModificationAllowedError' ||
        error.message?.includes('createSyncAccessHandle') ||
        error.message?.includes('Access Handle');

      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <View style={[styles.badge, isLockError ? styles.badgeWarning : styles.badgeError]}>
              <Text style={[styles.badgeText, isLockError ? styles.badgeTextWarning : styles.badgeTextError]}>
                {isLockError ? 'STORAGE CONFLICT' : 'DATABASE ERROR'}
              </Text>
            </View>

            <Text style={styles.title}>
              {isLockError ? 'App Open in Another Tab' : 'Failed to Load Database'}
            </Text>

            <Text style={styles.message}>
              {isLockError
                ? 'On the web, SQLite requires exclusive access to storage. If you have this app open in another browser tab or window, please close it and reload.'
                : error.message || 'An unexpected error occurred while initializing SQLite.'}
            </Text>

            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
                onPress={this.handleReload}>
                <Text style={styles.primaryButtonText}>Reload Page</Text>
              </Pressable>

              {Platform.OS === 'web' && (
                <Pressable
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
                  onPress={this.handleClearWebStorage}>
                  <Text style={styles.secondaryButtonText}>Clear Web Storage & Reset</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 28,
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    boxShadow: '0px 8px 24px rgba(15, 23, 42, 0.08)',
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 16,
  },
  badgeWarning: {
    backgroundColor: '#fef3c7',
  },
  badgeError: {
    backgroundColor: '#fee2e2',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  badgeTextWarning: {
    color: '#b45309',
  },
  badgeTextError: {
    color: '#b91c1c',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 24,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.75,
  },
});
