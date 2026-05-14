Contexte global ATHLO — Migration Web → Mobile

Projet : App mobile de coaching sportif (migration depuis une app web finalisée)
Frontend mobile : artifacts/mobile/ — Expo 54 / React Native / TypeScript / Expo Router / NativeWind / pnpm
Backend : Django REST Framework + Simple JWT — http://localhost:8000
Variable : EXPO_PUBLIC_API_URL=http://localhost:8000

Objectif : reproduire fidèlement l'app web sur mobile, même design system, mêmes endpoints.

Design system web (à reproduire avec NativeWind) :
- Fond principal : #121212 / #0B0B0F
- Fond card : #1E1E1E
- Fond card alt : #2D2D2D
- Accent : #FF6B00 (orange)
- Texte : blanc / gray-400 / gray-500
- Border cards : #2D2D2D
- Titres : font-black italic uppercase tracking-tighter
- Radius : rounded-2xl / rounded-3xl

Architecture frontend mobile :
- lib/api.ts : client HTTP avec header Authorization Bearer
- lib/*-api.ts : fonctions typées par domaine
- hooks/useXxx.ts : { data, isLoading, error, refetch }
- context/AuthContext.tsx : user, token, role, login(), logout(), isLoading
- app/(auth)/ : login, register, forgot-password, reset-password
- app/(tabs)/coach/ : écrans espace coach
- app/(tabs)/athlete/ : écrans espace athlète
- app/(tabs)/prospect/ : écrans espace prospect

Rôles : coach (a coach_profile) / athlete (a client_profile) / prospect
Auth : JWT dans AsyncStorage, refresh via POST /api/auth/token/refresh/ sur 401

Règles de code :
- TypeScript strict, aucun "any"
- Jamais de <form> tag → <View> + onPress sur le bouton
- KeyboardAvoidingView obligatoire sur tous les écrans avec inputs
- FlatList pour toutes les listes (jamais de map dans ScrollView sur longues listes)
- Images : <Image source={{ uri }} style={{ width, height }} /> avec dimensions
- Chaque écran gère : loading (skeleton/spinner), error (message + retry), empty (illustration + CTA)
- Logique dans hooks/, UI dans app/
- localStorage → AsyncStorage (toujours await)
- Recharts → victory-native
- FullCalendar → react-native-calendars
- Modales web → BottomSheet (@gorhom/bottom-sheet) ou écran modal Expo Router
- Stripe web → @stripe/stripe-react-native