import React from "react";
import { View, Text, TouchableOpacity, Modal, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export interface BookingSuccessSummary {
  bookingCode: string;
  serviceName: string;
  outletName: string;
  scheduleLabel: string;
  vehicleLabel: string;
  paymentLabel: string;
  totalPrice: number;
  title?: string;
  subtitle?: string;
}

interface BookingSuccessModalProps {
  visible: boolean;
  summary: BookingSuccessSummary | null;
  onViewOrders: () => void;
  onClose: () => void;
}

export default function BookingSuccessModal({
  visible,
  summary,
  onViewOrders,
  onClose,
}: BookingSuccessModalProps) {
  if (!summary) return null;

  const formatRp = (n: number) => "Rp " + Number(n || 0).toLocaleString("id-ID");

  const rows = [
    { label: "Kode Booking", value: summary.bookingCode },
    { label: "Layanan", value: summary.serviceName },
    { label: "Cabang", value: summary.outletName },
    { label: "Jadwal", value: summary.scheduleLabel },
    { label: "Kendaraan", value: summary.vehicleLabel },
    { label: "Pembayaran", value: summary.paymentLabel },
    { label: "Estimasi Biaya", value: formatRp(summary.totalPrice), highlight: true },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="checkmark-circle" size={44} color="#1D4ED8" />
          </View>

          <Text style={styles.title}>{summary.title || "Booking Berhasil!"}</Text>
          <Text style={styles.subtitle}>
            {summary.subtitle || "Reservasi servis Anda telah terdaftar dan siap diproses."}
          </Text>

          <View style={styles.summaryBox}>
            {rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <Text style={styles.label}>{row.label}</Text>
                <Text
                  style={[styles.value, row.highlight && styles.valueHighlight]}
                  numberOfLines={2}
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={onViewOrders} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Lihat Pesanan Saya</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.secondaryBtnText}>Tutup</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
  },
  subtitle: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 16,
  },
  summaryBox: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 5,
  },
  label: {
    fontSize: 12,
    color: "#64748B",
    flex: 1,
  },
  value: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1.3,
    textAlign: "right",
  },
  valueHighlight: {
    color: "#1D4ED8",
    fontWeight: "700",
    fontSize: 13,
  },
  primaryBtn: {
    width: "100%",
    backgroundColor: "#1D4ED8",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryBtn: {
    width: "100%",
    backgroundColor: "#EFF6FF",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: "#1D4ED8",
    fontSize: 13,
    fontWeight: "600",
  },
});
