import { FileX, Copy, Clock, HardDrive } from 'lucide-react'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'

type FilterType = 'all' | 'duplicates' | 'temporals' | 'large' | 'old'

interface FiltersProps {
  activeFilter: FilterType
  onFilterChange: (filter: FilterType) => void
  counts: {
    all: number
    duplicates: number
    temporals: number
    large: number
    old: number
  }
}

export function Filters({ activeFilter, onFilterChange, counts }: FiltersProps) {
  const filters: { id: FilterType; label: string; icon: typeof Copy; count: number }[] = [
    { id: 'all', label: 'Todos', icon: FileX, count: counts.all },
    { id: 'duplicates', label: 'Duplicados', icon: Copy, count: counts.duplicates },
    { id: 'temporals', label: 'Temporales', icon: FileX, count: counts.temporals },
    { id: 'large', label: 'Grandes', icon: HardDrive, count: counts.large },
    { id: 'old', label: 'Antiguos', icon: Clock, count: counts.old },
  ]

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <Button
          key={filter.id}
          variant={activeFilter === filter.id ? 'default' : 'outline'}
          size="sm"
          onClick={() => onFilterChange(filter.id)}
          className={cn(
            'flex items-center gap-2',
            activeFilter === filter.id && 'bg-primary text-primary-foreground'
          )}
        >
          <filter.icon className="h-4 w-4" />
          {filter.label}
          <span className={cn(
            'ml-1 px-2 py-0.5 rounded-full text-xs',
            activeFilter === filter.id ? 'bg-primary-foreground/20' : 'bg-muted'
          )}>
            {filter.count}
          </span>
        </Button>
      ))}
    </div>
  )
}