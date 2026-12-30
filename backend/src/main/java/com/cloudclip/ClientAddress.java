package com.cloudclip;

import jakarta.servlet.http.HttpServletRequest;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.HexFormat;

/** Who to count a request against. */
final class ClientAddress {
    private ClientAddress() {}

    /**
     * Tomcat has already replaced the address with the forwarded one if the request came through a trusted
     * proxy. One IPv6 customer usually holds a whole /64, so that counts as one client.
     */
    static String of(HttpServletRequest request) {
        String address = request.getRemoteAddr();
        if (!address.contains(":")) return address;
        try {
            return InetAddress.getByName(address) instanceof Inet6Address v6
                    ? HexFormat.of().formatHex(v6.getAddress(), 0, 8)
                    : address;
        } catch (UnknownHostException e) {
            return address;
        }
    }
}
