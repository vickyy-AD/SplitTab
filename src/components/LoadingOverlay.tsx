import React from 'react';
import {View, ActivityIndicator, StyleSheet, Modal} from 'react-native';
import {useTheme} from '@/theme/ThemeContext';

interface Props {
  visible: boolean;
}

export default function LoadingOverlay({visible}: Props) {
  const {colors, isDark} = useTheme();
  
  return (
    <Modal transparent visible={visible} statusBarTranslucent>
      <View style={[styles.container, {backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.4)'}]}>
        <View style={[styles.box, {backgroundColor: colors.card, shadowColor: colors.shadow}]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    borderRadius: 20,
    padding: 32,
    elevation: 12,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
});
