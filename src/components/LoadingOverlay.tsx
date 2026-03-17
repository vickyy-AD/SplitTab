import React from 'react';
import {View, ActivityIndicator, StyleSheet, Modal} from 'react-native';

interface Props {
  visible: boolean;
}

export default function LoadingOverlay({visible}: Props) {
  return (
    <Modal transparent visible={visible} statusBarTranslucent>
      <View style={styles.container}>
        <View style={styles.box}>
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
});
