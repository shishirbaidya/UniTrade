import { BookOpen, Calculator, Laptop, PencilRuler, Tag } from 'lucide-react';

const ICONS = [
  [/book/i, BookOpen],
  [/calc/i, Calculator],
  [/electron|laptop|gadget|phone/i, Laptop],
  [/supply|station|note|academic/i, PencilRuler],
];

export default function CategoryIcon({ name, size = 18 }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(name || ''))?.[1] || Tag;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}
