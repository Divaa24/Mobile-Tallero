import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from "react-native";
import api, { unwrapData, getErrorMessage } from "../services/api";

interface InlineVehicleFormProps {
  onCreated: (vehicle: any) => void;
  onCancel?: () => void;
}

export default function InlineVehicleForm({ onCreated, onCancel }: InlineVehicleFormProps) {
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [vehicleType, setVehicleType] = useState<"CAR" | "MOTORCYCLE">("CAR");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async () => {
    if (!brand.trim() || !model.trim() || !licensePlate.trim()) {
      setErrorMsg("Merek, model, dan nomor polisi wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setErrorMsg(null);
      const res = await api.post("/vehicles", {
        brand: brand.trim(),
        model: model.trim(),
        year: new Date().getFullYear(),
        licensePlate: licensePlate.trim().toUpperCase(),
        type: vehicleType,
      });

      const raw = unwrapData(res);
      const created = raw?.vehicle || raw;
      setBrand("");
      setModel("");
      setLicensePlate("");
      onCreated(created);
    } catch (err: any) {
      setErrorMsg(getErrorMessage(err, "Gagal menambahkan kendaraan."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tambah Kendaraan Baru</Text>

      <View style={styles.typeRow}>
        {[
          { id: "CAR" as const, label: "Mobil" },
          { id: "MOTORCYCLE" as const, label: "Motor" },
        ].map((item) => {
          const active = vehicleType === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.typeChip, active && styles.typeChipActive]}
              onPress={() => setVehicleType(item.id)}
            >
              <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.rowInputs}>
        <TextInput
          style={[styles.input, { flex: 1, marginRight: 8 }]}
          placeholder="Merek (cth. Toyota)"
          placeholderTextColor="#94A3B8"
          value={brand}
          onChangeText={setBrand}
        />
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="Model (cth. Avanza)"
          placeholderTextColor="#94A3B8"
          value={model}
          onChangeText={setModel}
        />
      </View>

      <TextInput
        style={styles.input}
        placeholder="Nomor Polisi (cth. B 1234 XYZ)"
        placeholderTextColor="#94A3B8"
        autoCapitalize="characters"
        value={licensePlate}
        onChangeText={setLicensePlate}
      />

      {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

      <View style={styles.actions}>
        {onCancel && (
          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} disabled={saving}>
            <Text style={styles.cancelText}>Batal</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.saveText}>Simpan Kendaraan</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 8,
  },
  typeChipActive: {
    backgroundColor: "#1D4ED8",
    borderColor: "#1D4ED8",
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
  },
  typeChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  rowInputs: {
    flexDirection: "row",
  },
  input: {
    height: 40,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 12,
    color: "#0F172A",
    marginBottom: 8,
    ...Platform.select({
      web: { outlineWidth: 0, outlineStyle: "none" } as any,
    }),
  },
  errorText: {
    fontSize: 11,
    color: "#DC2626",
    marginBottom: 8,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
  },
  cancelText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1D4ED8",
  },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#1D4ED8",
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
