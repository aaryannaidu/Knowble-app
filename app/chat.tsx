import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Platform,
  SafeAreaView,
  KeyboardAvoidingView,
  Animated,
  Easing,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { sendChatMessage } from './(auth)/api';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  const flatListRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<TextInput>(null);

  const router = useRouter();
  const params = useLocalSearchParams();
  const videoId = params.video_id as string | undefined;

  useEffect(() => {
    console.log('Chat screen loaded with videoId:', videoId);
  }, [videoId]);

  // Animated values for typing dots
  const dot1Animation = useRef(new Animated.Value(0)).current;
  const dot2Animation = useRef(new Animated.Value(0)).current;
  const dot3Animation = useRef(new Animated.Value(0)).current;

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser: true,
    };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setShowWelcome(false);
    setIsTyping(true);

    try {
      const response = await sendChatMessage(text, videoId);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response?.response || "Sorry, couldn't process that request.",
        isUser: false,
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, had trouble processing your request. Please try again.',
        isUser: false,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    if (!isTyping) {
      dot1Animation.setValue(0);
      dot2Animation.setValue(0);
      dot3Animation.setValue(0);
      return;
    }
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(dot1Animation, { toValue: 1, duration: 400, easing: Easing.ease, useNativeDriver: true }),
          Animated.timing(dot1Animation, { toValue: 0, duration: 400, easing: Easing.ease, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(200),
          Animated.timing(dot2Animation, { toValue: 1, duration: 400, easing: Easing.ease, useNativeDriver: true }),
          Animated.timing(dot2Animation, { toValue: 0, duration: 400, easing: Easing.ease, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(400),
          Animated.timing(dot3Animation, { toValue: 1, duration: 400, easing: Easing.ease, useNativeDriver: true }),
          Animated.timing(dot3Animation, { toValue: 0, duration: 400, easing: Easing.ease, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, [isTyping, dot1Animation, dot2Animation, dot3Animation]);

  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      // Allow layout to settle before scrolling
      const t = setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
      return () => clearTimeout(t);
    }
  }, [messages, isTyping]);

  const renderItem = ({ item }: { item: Message }) => {
    return (
      <View style={[styles.messageContainer, item.isUser ? styles.userMessage : styles.botMessage]}>
        <Text style={[styles.messageText, item.isUser ? styles.userMessageText : styles.botMessageText]}>
          {item.text}
        </Text>
      </View>
    );
  };

  const typingBubble = (
    <View style={styles.typingIndicator}>
      <View style={styles.dotContainer}>
        <Animated.View
          style={[
            styles.dot,
            { opacity: dot1Animation.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
          ]}
        />
        <Animated.View
          style={[
            styles.dot,
            { opacity: dot2Animation.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
          ]}
        />
        <Animated.View
          style={[
            styles.dot,
            { opacity: dot3Animation.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
          ]}
        />
      </View>
    </View>
  );

  const headerHeightOffset = Platform.OS === 'ios' ? 90 : 70;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '',
          headerStyle: { backgroundColor: '#121212' },
          headerTintColor: '#fff',
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={{ marginLeft: 10 }}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.keyboardAvoidView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={headerHeightOffset}
      >
        {showWelcome ? (
          <View style={styles.welcomeWrapper}>
            <Text style={styles.welcomeTitle}>NAIDU</Text>
            <Text style={styles.welcomeSubtitle}>How can I help you today?</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={isTyping ? [...messages, { id: 'typing', text: '', isUser: false } as Message] : messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.messageList, { paddingBottom: 16 }]}
            ListFooterComponent={isTyping ? typingBubble : null}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Message NAIDU..."
              placeholderTextColor="#8e8e8e"
              multiline
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(inputText)}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              onPress={() => sendMessage(inputText)}
              disabled={!inputText.trim()}
            >
              <Ionicons name="arrow-up" size={20} color={inputText.trim() ? '#000' : '#8e8e8e'} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  keyboardAvoidView: { flex: 1 },
  messageList: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  messageContainer: { maxWidth: '80%', marginBottom: 16, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  userMessage: { alignSelf: 'flex-end', backgroundColor: '#2f2f2f' },
  botMessage: { alignSelf: 'flex-start', backgroundColor: '#1e1e1e' },
  messageText: { fontSize: 15, lineHeight: 20 },
  userMessageText: { color: '#fff' },
  botMessageText: { color: '#ececec' },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 12 : 12,
    backgroundColor: '#121212',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2f2f2f',
    borderRadius: 26,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 4,
  },
  input: { flex: 1, color: '#fff', fontSize: 15, maxHeight: 100, paddingVertical: 10, paddingRight: 8 },
  sendButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  sendButtonDisabled: { backgroundColor: '#2f2f2f' },
  typingIndicator: {
    alignSelf: 'flex-start',
    backgroundColor: '#1e1e1e',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 18,
    marginBottom: 16,
    marginLeft: 16,
  },
  dotContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ececec', marginHorizontal: 2 },
  welcomeWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 100 },
  welcomeTitle: { fontSize: 32, fontWeight: '600', color: '#fff', marginBottom: 12, textAlign: 'center' },
  welcomeSubtitle: { fontSize: 16, color: '#8e8e8e', textAlign: 'center', marginBottom: 32 },
});
