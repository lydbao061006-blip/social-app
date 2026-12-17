package com.example.social.common.util;

public final class PageUtil {
    private PageUtil() {}

    /** Gioi han kich thuoc trang de tranh bi lay qua nhieu du lieu. */
    public static int size(int size) {
        return Math.max(1, Math.min(size, 50));
    }

    public static int page(int page) {
        return Math.max(0, page);
    }
}
