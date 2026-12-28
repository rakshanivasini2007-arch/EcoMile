import {
  Car,
  Bike,
  Bus,
  TrainFront,
  Zap,
  Footprints,
  CircleDot,
} from 'lucide-react';

export default function ModeIcon({ mode, className = 'h-4 w-4' }) {
  switch (mode) {
    case 'car':
      return <Car className={className} />;
    case 'bike':
      return <CircleDot className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'metro':
      return <TrainFront className={className} />;
    case 'ev':
      return <Zap className={className} />;
    case 'cycle':
      return <Bike className={className} />;
    case 'walk':
      return <Footprints className={className} />;
    default:
      return <Car className={className} />;
  }
}
