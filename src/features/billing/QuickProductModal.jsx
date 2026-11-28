import ProductFormModal from '../products/ProductFormModal';

export default function QuickProductModal({
  isOpen,
  onClose,
  onCreated,
  initialName = '',
}) {
  return (
    <ProductFormModal
      isOpen={isOpen}
      onClose={onClose}
      onSaved={onCreated}
      initialName={initialName}
      isQuickCreate
    />
  );
}
