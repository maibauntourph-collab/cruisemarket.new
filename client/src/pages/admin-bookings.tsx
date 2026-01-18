import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Users, Edit2, Trash2, Eye, Loader2 } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface BookingResult {
  id: string;
  bookingReference: string;
  status: string;
  totalPrice: string;
  currency: string;
  adults: number;
  children: number;
  infants: number;
  userId: string;
  cruise: {
    name: string;
    cruiseLine: string;
    shipName: string;
    departureDate: string;
    returnDate: string;
    departurePort: string;
  };
  cabin: {
    name: string;
    description: string;
  };
  createdAt: string;
}

interface BookingDetailModalProps {
  booking: BookingResult | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: (status: string) => void;
  isSaving: boolean;
}

function BookingDetailModal({
  booking,
  isOpen,
  onClose,
  onStatusChange,
  isSaving,
}: BookingDetailModalProps) {
  if (!isOpen || !booking) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl mx-4">
        <CardHeader className="border-b flex flex-row items-center justify-between">
          <CardTitle>예약 상세</CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </CardHeader>
        <CardContent className="py-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">예약번호</p>
              <p className="font-semibold">{booking.bookingReference}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">상태</p>
              <Select value={booking.status} onValueChange={onStatusChange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">대기중</SelectItem>
                  <SelectItem value="confirmed">확정</SelectItem>
                  <SelectItem value="cancelled">취소</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">크루즈 정보</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <p>크루즈명: {booking.cruise.name}</p>
              <p>선사: {booking.cruise.cruiseLine}</p>
              <p>선박명: {booking.cruise.shipName}</p>
              <p>출발항: {booking.cruise.departurePort}</p>
              <p>출발일: {new Date(booking.cruise.departureDate).toLocaleDateString('ko-KR')}</p>
              <p>귀항일: {new Date(booking.cruise.returnDate).toLocaleDateString('ko-KR')}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">객실 정보</h4>
            <div className="text-sm">
              <p>객실: {booking.cabin.name}</p>
              <p className="text-muted-foreground">{booking.cabin.description}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">승객 정보</h4>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <p>성인: {booking.adults}명</p>
              <p>어린이: {booking.children}명</p>
              <p>유아: {booking.infants}명</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">결제 정보</h4>
            <div className="text-sm">
              <p>요금: {booking.totalPrice} {booking.currency}</p>
              <p className="text-muted-foreground">예약일: {new Date(booking.createdAt).toLocaleDateString('ko-KR')}</p>
            </div>
          </div>

          <div className="flex gap-2 justify-end border-t pt-4">
            <Button variant="outline" onClick={onClose}>
              닫기
            </Button>
            <Button disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  저장 중...
                </>
              ) : (
                "저장"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminBookings() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin, isLoading } = useAdmin();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedBooking, setSelectedBooking] = useState<BookingResult | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const { data: bookings = [], isLoading: isLoadingBookings } = useQuery<BookingResult[]>({
    queryKey: ["/api/admin/bookings"],
    enabled: !!isAdmin,
  });

  const updateBookingMutation = useMutation({
    mutationFn: async (data: { id: string; status: string }) => {
      const response = await fetch(`/api/admin/bookings/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: data.status }),
      });
      if (!response.ok) throw new Error('Failed to update booking');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      toast({ description: "예약 상태가 업데이트되었습니다." });
      setIsDetailModalOpen(false);
    },
    onError: () => {
      toast({ description: "업데이트 실패", variant: "destructive" });
    },
  });

  const deleteBookingMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const response = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete booking');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      toast({ description: "예약이 삭제되었습니다." });
    },
    onError: () => {
      toast({ description: "삭제 실패", variant: "destructive" });
    },
  });

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
      const matchesSearch =
        booking.bookingReference.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.cruise.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.cruise.cruiseLine.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [bookings, statusFilter, searchTerm]);

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
    };
    const labels: Record<string, string> = {
      pending: "대기중",
      confirmed: "확정",
      cancelled: "취소",
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-semibold ${colors[status] || 'bg-gray-100'}`}>
        {labels[status] || status}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => setLocation("/admin")}
              className="gap-2"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
              돌아가기
            </Button>
            <div className="flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold">예약 관리</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <Input
            placeholder="예약번호, 크루즈명, 선사명 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="input-search-bookings"
            className="flex-1"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 상태</SelectItem>
              <SelectItem value="pending">대기중</SelectItem>
              <SelectItem value="confirmed">확정</SelectItem>
              <SelectItem value="cancelled">취소</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Bookings Table */}
        <Card>
          {isLoadingBookings ? (
            <CardContent className="py-12 text-center">
              <div className="flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
              <p className="mt-4 text-muted-foreground">로딩 중...</p>
            </CardContent>
          ) : filteredBookings.length === 0 ? (
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">예약이 없습니다.</p>
            </CardContent>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>예약번호</TableHead>
                    <TableHead>크루즈</TableHead>
                    <TableHead>선사</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead>요금</TableHead>
                    <TableHead>승객</TableHead>
                    <TableHead>예약일</TableHead>
                    <TableHead className="text-right">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBookings.map((booking) => (
                    <TableRow
                      key={booking.id}
                      data-testid={`booking-row-${booking.id}`}
                    >
                      <TableCell className="font-semibold">
                        {booking.bookingReference}
                      </TableCell>
                      <TableCell>{booking.cruise.name}</TableCell>
                      <TableCell>{booking.cruise.cruiseLine}</TableCell>
                      <TableCell>{getStatusBadge(booking.status)}</TableCell>
                      <TableCell>
                        {booking.totalPrice} {booking.currency}
                      </TableCell>
                      <TableCell>
                        성인 {booking.adults} / 어린이 {booking.children} / 유아 {booking.infants}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(booking.createdAt).toLocaleDateString('ko-KR')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedBooking(booking);
                              setIsDetailModalOpen(true);
                            }}
                            data-testid={`button-view-booking-${booking.id}`}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              deleteBookingMutation.mutate(booking.id);
                            }}
                            data-testid={`button-delete-booking-${booking.id}`}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </main>

      {/* Detail Modal */}
      <BookingDetailModal
        booking={selectedBooking}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onStatusChange={(status) => {
          if (selectedBooking) {
            updateBookingMutation.mutate({
              id: selectedBooking.id,
              status,
            });
          }
        }}
        isSaving={updateBookingMutation.isPending}
      />
    </div>
  );
}
