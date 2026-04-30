export enum TransactionType {
    INCOME = 'INCOME',
    EXPENSE = 'EXPENSE'
}

export enum TransactionCategory {
    // Income
    ROOM_REVENUE = 'ROOM_REVENUE',
    PRODUCT_SALE = 'PRODUCT_SALE',
    SERVICE = 'SERVICE',
    OTHER_INCOME = 'OTHER_INCOME',

    // Expense
    STOCK_PURCHASE = 'STOCK_PURCHASE',
    UTILITY = 'UTILITY',
    MAINTENANCE = 'MAINTENANCE',
    SALARY = 'SALARY',
    OTHER_EXPENSE = 'OTHER_EXPENSE',

    // Transaction categories
    TRANSACTION = 'TRANSACTION'
}
