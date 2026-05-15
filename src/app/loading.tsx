'use client';

import { Progress } from "@/components/ui/progress";

export default function Loading() {
  return (
    <div className="fixed top-0 left-0 right-0 z-[500] h-1.5 pointer-events-none">
      <Progress 
        value={undefined} 
        className="h-full rounded-none bg-white/10" 
        indicatorClassName="bg-white"
      />
    </div>
  );
}
