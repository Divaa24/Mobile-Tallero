import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import api, {
  unwrapData,
  SERVER_URL,
  getErrorMessage,
  createMidtransSnapSession,
} from "../services/api";
import InlineVehicleForm from "../components/InlineVehicleForm";
import BookingSuccessModal, { BookingSuccessSummary } from "../components/BookingSuccessModal";
import MidtransPaymentModal, { MidtransPaymentSession } from "../components/MidtransPaymentModal";
import {
  PAYMENT_METHODS,
  PaymentMethodCode,
  TIME_SLOTS,
  buildBookingDateIso,
  getPaymentMethodLabel,
  isOnlinePayment,
} from "../constants/booking";

const SERVICE_IMAGES = [
  `${SERVER_URL}/uploads/images/air-filter.png`,
  `${SERVER_URL}/uploads/images/oil-car.png`,
  `${SERVER_URL}/uploads/images/battery.png`,
  `${SERVER_URL}/uploads/images/workshop.jpg`,
  `${SERVER_URL}/uploads/images/brake-pad.png`,
  `${SERVER_URL}/uploads/images/tire.png`,
  `${SERVER_URL}/uploads/images/fluid.png`,
  `${SERVER_URL}/uploads/images/spark-plug.png`,
];

export default function BookingScreen({ navigation }: any) {
  const [services, setServices] = useState<any[]>([]);
  const [outlets, setOutlets] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [bookingItem, setBookingItem] = useState<any | null>(null);
  const [selectedOutletId, setSelectedOutletId] = useState<string>("");
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState("10:00");
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethodCode>("CASH");
  const [showInlineVehicle, setShowInlineVehicle] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successSummary, setSuccessSummary] = useState<BookingSuccessSummary | null>(null);
  const [paymentSession, setPaymentSession] = useState<MidtransPaymentSession | null>(null);

  const refreshVehicles = useCallback(async () => {
    try {
      const vRes = await api.get("/vehicles/my");
      const raw = unwrapData(vRes);
      const list = Array.isArray(raw) ? raw : raw?.vehicles;
      if (Array.isArray(list)) {
        setVehicles(list);
        if (list.length > 0) {
          setSelectedVehicleId((prev) => prev || list[0].id);
        }
      }
    } catch {
      // Ignore silent vehicle refresh errors
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshVehicles();
    }, [refreshVehicles])
  );

  useEffect(() => {
    const loadMaster = async () => {
      try {
        const [sRes, oRes, vRes] = await Promise.allSettled([
          api.get("/services"),
          api.get("/outlets"),
          api.get("/vehicles/my"),
        ]);

        if (sRes.status === "fulfilled") {
          const raw = unwrapData(sRes.value);
          const list = Array.isArray(raw) ? raw : raw?.services;
          if (Array.isArray(list)) {
            setServices(
              list.map((s: any, idx: number) => ({
                ...s,
                rating: s.rating || "4.9",
                reviews: s.reviewsCount || 120,
                imageUrl: s.imageUrl || SERVICE_IMAGES[idx % SERVICE_IMAGES.length],
              }))
            );
          }
        }
        if (oRes.status === "fulfilled") {
          const raw = unwrapData(oRes.value);
          const list = Array.isArray(raw) ? raw : raw?.outlets;
          if (Array.isArray(list) && list.length > 0) {
            setOutlets(list);
            setSelectedOutletId(list[0].id);
          }
        }
        if (vRes.status === "fulfilled") {
          const raw = unwrapData(vRes.value);
          const list = Array.isArray(raw) ? raw : raw?.vehicles;
          if (Array.isArray(list) && list.length > 0) {
            setVehicles(list);
            setSelectedVehicleId(list[0].id);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    loadMaster();
  }, []);

  const formatRp = (n: number) => "Rp " + Number(n || 0).toLocaleString("id-ID");

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const openBookingSheet = (srv: any) => {
    setBookingError(null);
    setShowInlineVehicle(vehicles.length === 0);
    setBookingItem(srv);
  };

  const confirmBooking = async () => {
    if (!bookingItem) return;
    setBookingError(null);

    if (!selectedOutletId) {
      setBookingError("Cabang bengkel belum tersedia. Silakan coba lagi.");
      return;
    }
    if (!selectedVehicleId) {
      setShowInlineVehicle(true);
      setBookingError("Pilih atau tambahkan data kendaraan Anda terlebih dahulu.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post("/bookings", {
        vehicleId: Number(selectedVehicleId),
        outletId: Number(selectedOutletId),
        serviceId: Number(bookingItem.id),
        bookingDate: buildBookingDateIso(selectedTime),
        paymentMethod: selectedPayment,
      });

      const rawBooking = unwrapData(res);
      const created = rawBooking?.booking || rawBooking;
      const chosenOutlet = outlets.find((o) => String(o.id) === String(selectedOutletId));
      const chosenVehicle = vehicles.find((v) => String(v.id) === String(selectedVehicleId));

      const chosenName = bookingItem.name;
      const chosenPrice = Number(created?.totalPrice ?? bookingItem.price);
      const bookingCode = created?.bookingCode || `TLR-${created?.id || "BARU"}`;
      const paymentLabel = getPaymentMethodLabel(selectedPayment);
      const summary: BookingSuccessSummary = {
        bookingCode,
        serviceName: chosenName,
        outletName: chosenOutlet?.name || "Tallero Auto Center",
        scheduleLabel: `Hari ini • ${selectedTime} WIB`,
        vehicleLabel: chosenVehicle
          ? `${chosenVehicle.brand} ${chosenVehicle.model} (${chosenVehicle.licensePlate})`
          : "Kendaraan Terpilih",
        paymentLabel,
        totalPrice: chosenPrice,
      };

      if (isOnlinePayment(selectedPayment)) {
        const snap = await createMidtransSnapSession(created.id);
        setBookingItem(null);
        setPaymentSession({
          bookingId: created.id,
          bookingCode,
          serviceName: chosenName,
          paymentMethod: selectedPayment,
          paymentMethodLabel: paymentLabel,
          totalPrice: chosenPrice,
          redirectUrl: snap.redirectUrl,
          summary,
        });
      } else {
        setBookingItem(null);
        setSuccessSummary(summary);
      }
    } catch (err: any) {
      setBookingError(getErrorMessage(err, "Gagal menyimpan jadwal booking."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topIcon} onPress={() => navigation.navigate("Home")}>
          <Ionicons name="chevron-back" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Layanan Populer</Text>
        <TouchableOpacity style={styles.topIcon} onPress={() => navigation.navigate("History")}>
          <Ionicons name="notifications-outline" size={20} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listScroll}>
        {loading ? (
          <ActivityIndicator size="large" color="#1D4ED8" style={{ marginVertical: 30 }} />
        ) : services.length === 0 ? (
          <Text style={styles.outletText}>Belum ada data layanan dari server.</Text>
        ) : (
          services.map((srv) => {
            const bookmarked = savedIds.includes(srv.id);
            return (
              <TouchableOpacity
                key={srv.id}
                style={styles.card}
                onPress={() => openBookingSheet(srv)}
                activeOpacity={0.88}
              >
                <Image source={{ uri: srv.imageUrl }} style={styles.thumb} resizeMode="cover" />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.outletText}>
                    {outlets[0]?.name || "Tallero Auto Center"}
                  </Text>
                  <Text style={styles.titleText} numberOfLines={1}>
                    {srv.name}
                  </Text>
                  <Text style={styles.priceText}>{formatRp(srv.price)}</Text>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={13} color="#F59E0B" />
                    <Text style={styles.ratingText}>
                      {srv.rating} ({srv.reviews} Ulasan)
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => toggleSave(srv.id)} style={{ alignSelf: "flex-start" }}>
                  <Ionicons
                    name={bookmarked ? "bookmark" : "bookmark-outline"}
                    size={18}
                    color={bookmarked ? "#1D4ED8" : "#94A3B8"}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={!!bookingItem}
        transparent
        animationType="slide"
        onRequestClose={() => setBookingItem(null)}
      >
        {bookingItem && (
          <View style={styles.modalOverlay}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.topTitle}>{bookingItem.name}</Text>
                <TouchableOpacity onPress={() => setBookingItem(null)}>
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.outletText}>Pilih Kendaraan</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginVertical: 8 }}>
                  {vehicles.map((v) => {
                    const active = String(v.id) === String(selectedVehicleId);
                    return (
                      <TouchableOpacity
                        key={v.id}
                        style={[styles.pill, active && styles.pillActive]}
                        onPress={() => {
                          setSelectedVehicleId(v.id);
                          setBookingError(null);
                        }}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {v.brand} {v.model} ({v.licensePlate})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  <TouchableOpacity
                    style={[styles.pill, showInlineVehicle && styles.pillActive]}
                    onPress={() => setShowInlineVehicle((prev) => !prev)}
                  >
                    <Text style={[styles.pillText, showInlineVehicle && styles.pillTextActive]}>
                      + Tambah Kendaraan
                    </Text>
                  </TouchableOpacity>
                </View>

                {showInlineVehicle && (
                  <InlineVehicleForm
                    onCreated={(createdVehicle) => {
                      setVehicles((prev) => [...prev, createdVehicle]);
                      setSelectedVehicleId(createdVehicle.id);
                      setShowInlineVehicle(false);
                      setBookingError(null);
                    }}
                    onCancel={vehicles.length > 0 ? () => setShowInlineVehicle(false) : undefined}
                  />
                )}

                <Text style={styles.outletText}>Pilih Cabang Bengkel</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginVertical: 8 }}>
                  {outlets.map((o) => {
                    const active = String(o.id) === String(selectedOutletId);
                    return (
                      <TouchableOpacity
                        key={o.id}
                        style={[styles.pill, active && styles.pillActive]}
                        onPress={() => setSelectedOutletId(o.id)}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {o.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.outletText}>Pilih Jam Kedatangan</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginVertical: 8 }}>
                  {TIME_SLOTS.map((jam) => {
                    const active = jam === selectedTime;
                    return (
                      <TouchableOpacity
                        key={jam}
                        style={[styles.pill, active && styles.pillActive]}
                        onPress={() => setSelectedTime(jam)}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {jam} WIB
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.outletText}>Pilih Metode Pembayaran</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", marginVertical: 8 }}>
                  {PAYMENT_METHODS.map((pm) => {
                    const active = pm.id === selectedPayment;
                    return (
                      <TouchableOpacity
                        key={pm.id}
                        style={[styles.pill, active && styles.pillActive]}
                        onPress={() => setSelectedPayment(pm.id)}
                      >
                        <Text style={[styles.pillText, active && styles.pillTextActive]}>
                          {pm.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {bookingError && (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorBannerText}>{bookingError}</Text>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                style={styles.bookBtn}
                disabled={submitting}
                onPress={confirmBooking}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.bookBtnText}>
                    Konfirmasi Booking • {formatRp(bookingItem.price)}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>

      <MidtransPaymentModal
        visible={!!paymentSession}
        session={paymentSession}
        onPaid={(_updated, sess) => {
          setPaymentSession(null);
          if (sess.summary) {
            setSuccessSummary({
              ...sess.summary,
              title: "Booking & Pembayaran Berhasil!",
              subtitle: "Pembayaran telah terkonfirmasi lunas.",
              paymentLabel: `${sess.summary.paymentLabel} • Lunas`,
            });
          } else {
            navigation.navigate("History");
          }
        }}
        onPayLater={() => {
          setPaymentSession(null);
          navigation.navigate("History");
        }}
      />

      <BookingSuccessModal
        visible={!!successSummary}
        summary={successSummary}
        onViewOrders={() => {
          setSuccessSummary(null);
          navigation.navigate("History");
        }}
        onClose={() => setSuccessSummary(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F8FAFC" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 54 : 24,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
  },
  topIcon: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  topTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 8,
    marginBottom: 8,
  },
  pillActive: { backgroundColor: "#1D4ED8", borderColor: "#1D4ED8" },
  pillText: { fontSize: 12, fontWeight: "500", color: "#64748B" },
  pillTextActive: { color: "#FFFFFF", fontWeight: "600" },
  listScroll: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 30 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  thumb: { width: 80, height: 80, borderRadius: 14, backgroundColor: "#EFF6FF" },
  outletText: { fontSize: 11, color: "#94A3B8" },
  titleText: { fontSize: 14, fontWeight: "700", color: "#0F172A", marginTop: 2 },
  priceText: { fontSize: 13, fontWeight: "700", color: "#1D4ED8", marginTop: 3 },
  ratingRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  ratingText: { fontSize: 11, color: "#64748B", marginLeft: 4 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.4)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "88%",
  },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  bookBtn: { backgroundColor: "#1D4ED8", paddingVertical: 14, borderRadius: 12, alignItems: "center", marginTop: 6 },
  bookBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  errorBanner: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  errorBannerText: { fontSize: 12, color: "#DC2626", fontWeight: "500" },
});