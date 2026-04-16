import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  Text,
  Alert,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { db } from './firebaseConfig';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { GeoPoint } from 'firebase/firestore';


export default function App() {
  const [lugares, setLugares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nomeLugar, setNomeLugar] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    carregarLugares();
  }, []);

  const carregarLugares = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'lugares'));
      const lista = [];
      querySnapshot.forEach((doc) => {
        lista.push({ id: doc.id, ...doc.data() });
      });
      setLugares(lista);
    } catch (error) {
      console.error('Erro ao carregar lugares:', error);
      Alert.alert('Erro', 'Falha ao carregar os lugares do Firestore.');
    } finally {
      setLoading(false);
    }
  };

  const obterLocalizacaoAtual = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Permita o acesso à localização para salvar o local.');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
    return location.coords;
  };

  const obterCoordenadas = (lugar) => {
    const origem = lugar.localizacao || lugar.geoPoint || lugar.location;
    if (origem && typeof origem.latitude === 'number' && typeof origem.longitude === 'number') {
      return { latitude: origem.latitude, longitude: origem.longitude };
    }
    if (typeof lugar.latitude === 'number' && typeof lugar.longitude === 'number') {
      return { latitude: lugar.latitude, longitude: lugar.longitude };
    }
    return null;
  };

  const salvarLugar = async () => {
    if (!nomeLugar.trim()) {
      Alert.alert('Nome obrigatório', 'Digite um nome para o local.');
      return;
    }

    setSalvando(true);
    try {
      const coords = await obterLocalizacaoAtual();
      if (!coords) {
        return;
      }

      const novoLugar = {
        nome: nomeLugar.trim(),
        descricao: `Local salvo em ${new Date().toLocaleTimeString()}`,
        localizacao: new GeoPoint(coords.latitude, coords.longitude)
      };

      await addDoc(collection(db, 'lugares'), novoLugar);
      setNomeLugar('');
      carregarLugares();
    } catch (error) {
      console.error('Erro ao salvar lugar:', error);
      Alert.alert('Erro', 'Não foi possível salvar o local.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: -21.76095,
          longitude: -43.34986,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {lugares.map((lugar) => {
          const coords = obterCoordenadas(lugar);
          if (!coords) {
            return null;
          }
          return (
            <Marker
              key={lugar.id}
              coordinate={coords}
              title={lugar.nome ?? 'Lugar'}
              description={lugar.descricao ?? ''}
            />
          );
        })}
      </MapView>

      <View style={styles.form}>
        <TextInput
          value={nomeLugar}
          onChangeText={setNomeLugar}
          placeholder="Digite um nome qualquer"
          style={styles.input}
          editable={!salvando}
        />
        <TouchableOpacity style={styles.button} onPress={salvarLugar} disabled={salvando}>
          <Text style={styles.buttonText}>{salvando ? 'Salvando...' : 'Salvar localização'}</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#000" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  form: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  input: {
    height: 44,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#4a90e2',
    borderRadius: 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
});
