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
  loadingLabel = 'Eliminando…',
  error = null,
  errorTitle = 'No se pudo completar la eliminación',
  tone = 'danger',
  icon = 'alert',
  confirmIcon,
  onConfirm,
  onCancel,
}) {
  const dismissible = !loading
  const confirmIconName =
    confirmIcon ?? (tone === 'danger' ? 'trash' : 'check')

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      icon={icon}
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
            className={`button button--${tone} confirm-dialog__confirm`}
            onClick={onConfirm}
            disabled={loading}
          >
            <Icon name={loading ? 'refresh' : confirmIconName} size={15} />
            {loading ? loadingLabel : confirmLabel}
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
          title={errorTitle}
          details={false}
          compact
        />
      ) : null}
    </Modal>
  )
}
