// ======================== SKELETON LOADER ========================
import './Skeleton.css';

export function ProductCardSkeleton() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-image shimmer" />
      <div className="skeleton-body">
        <div className="skeleton-line w-60 shimmer" />
        <div className="skeleton-line w-80 shimmer" />
        <div className="skeleton-line w-40 shimmer" />
        <div className="skeleton-row">
          <div className="skeleton-line w-30 shimmer" />
          <div className="skeleton-circle shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="skeleton-grid">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="skeleton-detail">
      <div className="skeleton-detail-image shimmer" />
      <div className="skeleton-detail-info">
        <div className="skeleton-line w-40 shimmer" />
        <div className="skeleton-line w-80 h-lg shimmer" />
        <div className="skeleton-line w-30 h-lg shimmer" />
        <div className="skeleton-line w-100 shimmer" />
        <div className="skeleton-line w-100 shimmer" />
        <div className="skeleton-line w-60 shimmer" />
        <div className="skeleton-row" style={{ marginTop: '20px' }}>
          <div className="skeleton-btn shimmer" />
          <div className="skeleton-btn shimmer" />
        </div>
      </div>
    </div>
  );
}

export default { ProductCardSkeleton, ProductGridSkeleton, ProductDetailSkeleton };
