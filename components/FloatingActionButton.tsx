import { View, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { useState, useRef } from 'react';
import { Plus, FileText, Mic, Camera } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface FloatingActionButtonProps {
  onAddTransaction: () => void;
  onTextInput?: () => void;
  onVoiceInput?: () => void;
  onCameraInput?: () => void;
}

export function FloatingActionButton({
  onAddTransaction,
  onTextInput,
  onVoiceInput,
  onCameraInput,
}: FloatingActionButtonProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggleExpand = () => {
    const toValue = isExpanded ? 0 : 1;
    setIsExpanded(!isExpanded);

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue,
        useNativeDriver: true,
        friction: 6,
      }),
      Animated.spring(rotateAnim, {
        toValue: isExpanded ? 0 : 1,
        useNativeDriver: true,
        friction: 6,
      }),
    ]).start();
  };

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  const handlePress = (callback?: () => void) => {
    if (callback) {
      callback();
    }
    toggleExpand();
  };

  return (
    <View style={styles.container}>
      {/* 子按钮 */}
      {isExpanded && (
        <View style={styles.subButtonsContainer}>
          <Animated.View
            style={{
              opacity: scaleAnim,
              transform: [{ scale: scaleAnim }],
            }}
          >
            <View style={styles.subButtons}>
              {onTextInput && (
                <TouchableOpacity
                  onPress={() => handlePress(onTextInput)}
                  style={styles.subButton}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#38bdf8', '#60a5fa']}
                    style={styles.subButtonGradient}
                  >
                    <FileText size={22} color="#ffffff" />
                  </LinearGradient>
                </TouchableOpacity>
              )}
              {onVoiceInput && (
                <TouchableOpacity
                  onPress={() => handlePress(onVoiceInput)}
                  style={styles.subButton}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#38bdf8', '#60a5fa']}
                    style={styles.subButtonGradient}
                  >
                    <Mic size={22} color="#ffffff" />
                  </LinearGradient>
                </TouchableOpacity>
              )}
              {onCameraInput && (
                <TouchableOpacity
                  onPress={() => handlePress(onCameraInput)}
                  style={styles.subButton}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#38bdf8', '#60a5fa']}
                    style={styles.subButtonGradient}
                  >
                    <Camera size={22} color="#ffffff" />
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>
        </View>
      )}

      {/* 主按钮 - 用于展开/收起菜单 */}
      <TouchableOpacity
        onPress={toggleExpand}
        style={styles.mainButton}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#ec4899', '#f472b6']}
          style={styles.mainButtonGradient}
        >
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Plus size={28} color="#ffffff" />
          </Animated.View>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    alignItems: 'flex-end',
  },
  subButtonsContainer: {
    position: 'absolute',
    bottom: 80,
    right: 0,
  },
  subButtons: {
    gap: 12,
    marginBottom: 12,
  },
  subButton: {
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#38bdf8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  subButtonGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainButton: {
    borderRadius: 32,
    overflow: 'hidden',
    shadowColor: '#ec4899',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  mainButtonGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
