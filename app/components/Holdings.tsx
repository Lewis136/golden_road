'use client';

export default function Holdings({ name, priceChange }: { name: string; priceChange: number }) {
  // 核心逻辑：权重随表现漂移
  const baseAssetWeight = 0.984;
  const baseCashWeight = 0.016;
  const growth = 1 + (priceChange / 100);
  
  const newAssetVal = baseAssetWeight * growth;
  const total = newAssetVal + baseCashWeight;
  const dynamicWeight = (newAssetVal / total) * 100;

  return (
    <div className="bg-[#0a0a0a] border border-white/5 rounded-[2rem] p-6 h-full flex flex-col justify-center">
      <div className="flex justify-between items-end mb-4">
        <span className="text-[10px] font-black tracking-widest text-gray-500 uppercase">Live Allocation</span>
        <span className="text-blue-500 font-mono font-bold">{dynamicWeight.toFixed(2)}%</span>
      </div>
      <div className="w-full bg-gray-900 h-2 rounded-full overflow-hidden mb-4">
        <div className="bg-blue-600 h-full transition-all duration-1000" style={{ width: `${dynamicWeight}%` }}></div>
      </div>
      <div className="flex justify-between text-[10px] font-bold uppercase tracking-tighter">
        <span className="text-gray-300">{name} Exposure</span>
        <span className="text-gray-600">Cash: {(100 - dynamicWeight).toFixed(2)}%</span>
      </div>
    </div>
  );
}
