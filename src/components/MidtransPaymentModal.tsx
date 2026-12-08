import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Platform,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api, { unwrapData, getErrorMessage } from "../services/api";
import { BookingSuccessSummary } from "./BookingSuccessModal";

export interface MidtransPaymentSession {
  bookingId: number | string;
  bookingCode: string;
  serviceName: string;
  paymentMethod?: string;
  paymentMethodLabel: string;
  totalPrice: number;
  redirectUrl: string;
  summary?: BookingSuccessSummary;
}

interface MidtransPaymentModalProps {
  visible: boolean;
  session: MidtransPaymentSession | null;
  onPaid: (updatedBooking: any, session: MidtransPaymentSession) => void;
  onPayLater: () => void;
}

export default function MidtransPaymentModal({
  visible,
  session,
  onPaid,
  onPayLater,
}: MidtransPaymentModalProps) {
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!session) return null;

  const formatRp = (n: number) => "Rp " + Number(n || 0).toLocaleString("id-ID");
  const isQris =
    session.paymentMethod === "QRIS" ||
    session.paymentMethodLabel.toUpperCase().includes("QRIS");
  const modalTitle = isQris ? "Pembayaran QRIS" : "Transfer Bank";

  const handleOpenNativeUrl = () => {
    Linking.openURL(session.redirectUrl);
  };

  const handleVerifyPayment = async () => {
    try {
      setVerifying(true);
      setErrorMsg(null);
      const res = await api.post(`/bookings/${session.bookingId}/verify-payment`);
      const raw = unwrapData(res);
      const updated = raw?.booking || raw;
      onPaid(updated, session);
    } catch (err: any) {
      setErrorMsg(getErrorMessage(err, "Gagal memverifikasi status pembayaran."));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!verifying) onPayLater();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.title}>{modalTitle}</Text>
              <Text style={styles.subtitle}>Total: {formatRp(session.totalPrice)}</Text>
            </View>
            <TouchableOpacity onPress={onPayLater} disabled={verifying} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {Platform.OS === "web" ? (
              <View style={styles.iframeBox}>
                {React.createElement("iframe", {
                  src: session.redirectUrl,
                  title: modalTitle,
                  scrolling: "yes",
                  style: {
                    width: "100%",
                    minHeight: 460,
                    height: 480,
                    border: "none",
                    borderRadius: 14,
                    backgroundColor: "#FFFFFF",
                  },
                  allow: "payment",
                })}
              </View>
            ) : (
              <View style={styles.nativeCard}>
                <Ionicons name="card-outline" size={36} color="#1D4ED8" />
                <Text style={styles.nativeTitle}>{session.serviceName}</Text>
                <Text style={styles.nativeDesc}>
                  Tekan tombol di bawah untuk membuka halaman pembayaran resmi Midtrans Sandbox,
                  lalu konfirmasi pelunasan setelah selesai.
                </Text>
                <TouchableOpacity style={styles.nativeOpenBtn} onPress={handleOpenNativeUrl}>
                  <Text style={styles.nativeOpenText}>Buka Halaman Pembayaran</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

            <TouchableOpacity
              style={styles.primaryBtn}
              disabled={verifying}
              onPress={handleVerifyPayment}
              activeOpacity={0.85}
            >
              {verifying ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Konfirmasi Pembayaran</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              disabled={verifying}
              onPress={onPayLater}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryBtnText}>Bayar Nanti</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "92%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    flexShrink: 0,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
  },
  subtitle: {
    fontSize: 13,
    color: "#1D4ED8",
    fontWeight: "700",
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollArea: {
    flexShrink: 1,
    minHeight: 0,
    overflow: "hidden",
    ...(Platform.OS === "web" ? ({ overflowY: "auto" } as any) : {}),
  },
  body: {
    paddingVertical: 10,
  },
  iframeBox: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    overflow: "hidden",
  },
  nativeCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  nativeTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 8,
    textAlign: "center",
  },
  nativeDesc: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 14,
    lineHeight: 18,
  },
  nativeOpenBtn: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  nativeOpenText: {
    color: "#1D4ED8",
    fontSize: 12,
    fontWeight: "600",
  },
  footer: {
    paddingTop: 10,
    backgroundColor: "#FFFFFF",
    flexShrink: 0,
  },
  errorText: {
    fontSize: 12,
    color: "#DC2626",
    textAlign: "center",
    marginBottom: 8,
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
    backgroundColor: "#F8FAFC",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
});
