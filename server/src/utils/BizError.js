class BizError extends Error {
    constructor(status, message) {
        super(message)
        this.status = status
        this.name = 'BizError'
    }
}

module.exports = BizError
