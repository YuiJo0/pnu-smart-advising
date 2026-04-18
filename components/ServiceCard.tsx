
import React from 'react';

interface ServiceCardProps {
  icon: string;
  title: string;
  description: string;
  onClick: () => void;
  status?: 'success' | 'pending' | 'error';
  isLoading?: boolean;
}

const ServiceCard: React.FC<ServiceCardProps> = ({ icon, title, description, onClick, status, isLoading }) => {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (isLoading) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <div 
      onClick={!isLoading ? onClick : undefined}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-disabled={isLoading ? 'true' : 'false'}
      className={`group p-8 bg-white rounded-[2.5rem] border border-gray-100 transition-all cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-1 relative flex flex-col ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <div className="absolute top-6 left-6">
        {isLoading ? (
          <div className="w-5 h-5 border-2 border-[#6A1B9A] border-t-transparent rounded-full animate-spin"></div>
        ) : status === 'success' ? (
          <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-[10px] font-black shadow-lg">✓</div>
        ) : status === 'error' ? (
          <div className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-black">!</div>
        ) : null}
      </div>

      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-3xl mb-6 group-hover:bg-[#6A1B9A]/5 transition-colors">
        {icon}
      </div>
      
      <h3 className="text-lg font-black text-gray-900 mb-3">{title}</h3>
      <p className="text-[11px] text-gray-500 font-bold leading-relaxed mb-6">{description}</p>
      
      <div className="mt-auto w-full py-3 rounded-xl bg-gray-50 text-[10px] font-black text-[#6A1B9A] group-hover:bg-[#6A1B9A] group-hover:text-white transition-all text-center uppercase tracking-widest">
        {isLoading ? 'جاري الفحص...' : 'تشغيل المراجعة'}
      </div>
    </div>
  );
};

export default ServiceCard;
