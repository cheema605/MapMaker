export type OrderStatus =
  | 'Processing'
  | 'Printing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'

export type Order = {
  id: string
  city: string
  style: string
  size: string
  frame: string
  status: OrderStatus
  date: string
  total: number
  eta: string
  thumb: string
}

export type SavedDesign = {
  id: string
  city: string
  style: string
  thumb: string
  updated: string
}

export const orders: Order[] = [
  {
    id: 'MRD-2049',
    city: 'Lisbon',
    style: 'Cream Terracotta',
    size: '50×70 cm',
    frame: 'Oak',
    status: 'Shipped',
    date: 'Jul 6, 2026',
    total: 78,
    eta: 'Jul 11',
    thumb: '/posters/poster-cream.png',
  },
  {
    id: 'MRD-2041',
    city: 'New York',
    style: 'Midnight Navy',
    size: '61×91 cm',
    frame: 'Black',
    status: 'Printing',
    date: 'Jul 4, 2026',
    total: 109,
    eta: 'Jul 12',
    thumb: '/posters/poster-navy.png',
  },
  {
    id: 'MRD-2033',
    city: 'Kyoto',
    style: 'Sage Garden',
    size: '30×40 cm',
    frame: 'No frame',
    status: 'Delivered',
    date: 'Jun 28, 2026',
    total: 39,
    eta: 'Delivered Jul 3',
    thumb: '/posters/poster-sage.png',
  },
  {
    id: 'MRD-2027',
    city: 'Berlin',
    style: 'Mono Black',
    size: '50×70 cm',
    frame: 'White',
    status: 'Delivered',
    date: 'Jun 20, 2026',
    total: 74,
    eta: 'Delivered Jun 26',
    thumb: '/posters/poster-mono.png',
  },
  {
    id: 'MRD-2019',
    city: 'Amsterdam',
    style: 'Cream Terracotta',
    size: '30×40 cm',
    frame: 'No frame',
    status: 'Processing',
    date: 'Jul 8, 2026',
    total: 39,
    eta: 'Jul 15',
    thumb: '/posters/poster-cream.png',
  },
]

export const savedDesigns: SavedDesign[] = [
  {
    id: 'DSN-11',
    city: 'Paris',
    style: 'Cream Terracotta',
    thumb: '/posters/poster-cream.png',
    updated: '2 days ago',
  },
  {
    id: 'DSN-12',
    city: 'Tokyo',
    style: 'Midnight Navy',
    thumb: '/posters/poster-navy.png',
    updated: '5 days ago',
  },
  {
    id: 'DSN-13',
    city: 'Oslo',
    style: 'Sage Garden',
    thumb: '/posters/poster-sage.png',
    updated: '1 week ago',
  },
]
