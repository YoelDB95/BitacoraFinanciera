import Modal from './Modal.jsx'
import Icon from './Icon.jsx'
import ErrorNotice from './ErrorNotice.jsx'

export default function ConfirmDialog({
  open,
  title,
  description,
  details = [],
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loading = false,
  error = null,
  onConfirm,
  onCancel,
}) {
  const dismissible = !loading

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      icon="alert"
      initialFocus=".confirm-dialog__cancel"
      dismissible={dismissible}
      footer={
        <>
          <button
            type="button"
            className="button button--ghost confirm-dialog__cancel"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="button button--danger confirm-dialog__confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            <Icon name={loading ? 'refresh' : 'trash'} size={15} />
            {loading ? 'Eliminando…' : confirmLabel}
          </button>
        </>
      }
    >
      {details.length > 0 && (
        <dl className="confirm-dialog__details">
          {details.map(({ label, value }) => (
            <div className="confirm-dialog__row" key={label}>
              <dt>{label}</dt>
              <dd>{value || '—'}</dd>
            </div>
          ))}
        </dl>
      )}

      {error ? (
        <ErrorNotice
          error={error}
          title="No se pudo completar la eliminación"
          details={false}
          compact
        />
      ) : null}
    </Modal>
  )
}
