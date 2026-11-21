import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  Circle,
  ArrowRight,
  Store,
  Package,
  Users,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  X,
  Radio,
} from 'lucide-react';

interface OnboardingWizardCardProps {
  user: any;
  productsCount: number;
  ordersCount: number;
  staffCount: number;
  onOpenFacebookConnect: () => void;
  onOpenStaffModal: () => void;
}

export const OnboardingWizardCard: React.FC<OnboardingWizardCardProps> = ({
  user,
  productsCount,
  ordersCount,
  staffCount,
  onOpenFacebookConnect,
  onOpenStaffModal,
}) => {
  const navigate = useNavigate();
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    return localStorage.getItem('omnihub_onboarding_dismissed') === 'true';
  });
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  if (isDismissed) return null;

  // Evaluate 4 Onboarding Steps
  const isStep1Done = Boolean(user?.fbPageId);
  const isStep2Done = productsCount > 0;
  const isStep3Done = staffCount > 0;
  const isStep4Done = ordersCount > 0;

  const completedCount = [isStep1Done, isStep2Done, isStep3Done, isStep4Done].filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 4) * 100);

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('omnihub_onboarding_dismissed', 'true');
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-5 shadow-xs transition-all">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Thiết Lập Gian Hàng Đa Kênh — {user?.shopName || 'Cửa Hàng Mới'}
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 uppercase tracking-wider">
                SaaS Onboarding
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hoàn thành 4 bước thiết lập chuẩn để bắt đầu vận hành tự động hoá bán hàng đa kênh.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/80 transition-colors cursor-pointer"
            title={isExpanded ? 'Thu gọn' : 'Mở rộng'}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            onClick={handleDismiss}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/80 transition-colors cursor-pointer"
            title="Đóng chỉ dẫn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar Strip */}
      <div className="mt-4 pt-3 border-t border-blue-100/80">
        <div className="flex items-center justify-between text-xs font-semibold mb-2 text-slate-700">
          <span>Tiến độ thiết lập cửa hàng</span>
          <span className="text-blue-700 font-bold">{completedCount}/4 bước ({progressPercent}%)</span>
        </div>
        <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 4 Steps Grid (Collapsible) */}
      {isExpanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-2">
          {/* Bước 1: Fanpage Facebook */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isStep1Done
                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                {isStep1Done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                1. Fanpage Facebook
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3 line-clamp-2">
              {isStep1Done
                ? `Đã liên kết Fanpage: ${user?.fbPageName || 'Chính thức'}`
                : 'Kết nối Fanpage để nhận tin nhắn Messenger và chốt đơn.'}
            </p>
            {!isStep1Done ? (
              <button
                onClick={onOpenFacebookConnect}
                className="w-full text-xs font-semibold py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Kết Nối Ngay</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Sẵn sàng nhắn tin</span>
              </div>
            )}
          </div>

          {/* Bước 2: Thêm sản phẩm kho */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isStep2Done
                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                {isStep2Done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                2. Danh Mục Sản Phẩm
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3 line-clamp-2">
              {isStep2Done
                ? `Kho đã có ${productsCount} sản phẩm sẵn sàng bán.`
                : 'Nạp sản phẩm gốc và liên kết Shopee Item ID để đồng bộ tồn kho.'}
            </p>
            {!isStep2Done ? (
              <button
                onClick={() => navigate('/products')}
                className="w-full text-xs font-semibold py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Thêm Sản Phẩm</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Kho hàng đã nạp</span>
              </div>
            )}
          </div>

          {/* Bước 3: Cấp tài khoản nhân viên */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isStep3Done
                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                {isStep3Done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                3. Nhân Viên Tư Vấn
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3 line-clamp-2">
              {isStep3Done
                ? `Đã cấp tài khoản cho ${staffCount} nhân viên (STAFF).`
                : 'Tạo tài khoản cho nhân viên trực chat, ẩn số liệu tài chính.'}
            </p>
            <button
              onClick={onOpenStaffModal}
              className={`w-full text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isStep3Done
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              <span>{isStep3Done ? 'Quản Lý Nhân Viên' : 'Cấp Tài Khoản'}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Bước 4: Chốt đơn 1-Click & VietQR */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isStep4Done
                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                {isStep4Done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                4. Luồng Chốt Đơn 1-Click
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3 line-clamp-2">
              {isStep4Done
                ? `Hệ thống đã ghi nhận ${ordersCount} đơn hàng đa kênh.`
                : 'Thử nghiệm trích xuất AI Parser và tạo mã VietQR tự động.'}
            </p>
            <button
              onClick={() => navigate('/chat')}
              className={`w-full text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isStep4Done
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              <span>{isStep4Done ? 'Vào Khung Chat' : 'Thử Nghiệm Ngay'}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

