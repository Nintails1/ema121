/**
 * ErrorBoundary
 *
 * React error boundary component capturing render/runtime errors in its
 * children and presenting a simple retry UI.
 *
 * Usage:
 * - Wrap any subtree that could throw during render, lifecycle or effects.
 *
 * Intent:
 * - Prevent the entire app from crashing by isolating errors to a contained
 *   area and allowing the user to retry.
 *
 * Considerations:
 * - This boundary logs errors to the console; for production consider
 *   forwarding errors to a monitoring service.
 * - Should not be used for control flow; only for unexpected errors.
 *
 * @packageDocumentation
 */
import React from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';

type Props = { children: React.ReactNode };
type State = { hasError: boolean; error?: Error };

export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Log and capture the thrown error. In production this is a good place
    // to forward the error and `info` to a monitoring service (Sentry, etc.)
    // so engineers can triage crashes. We also store the error in state so
    // the UI can surface the error message to the user.
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught', error, info);
    this.setState({ error });
  }

  reset = () => this.setState({ hasError: false, error: undefined });

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Something went wrong</Text>
          {this.state.error ? <Text style={styles.message}>{this.state.error.message}</Text> : null}
          <View style={styles.actions}>
            <Button title="Retry" onPress={this.reset} />
          </View>
        </View>
      );
    }
    return this.props.children as any;
  }
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#fff5f0', borderRadius: 6, borderWidth: 1, borderColor: '#ffd2b3', marginVertical: 8 },
  title: { fontWeight: '700', marginBottom: 8 },
  message: { marginBottom: 12 },
  actions: { flexDirection: 'row' }
});
