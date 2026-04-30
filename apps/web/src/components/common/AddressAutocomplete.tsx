import React, { useState, useEffect } from 'react';
import { Autocomplete, TextField, Grid2 as Grid } from '@mui/material';
import { addressService, AddressSearchResult, Province, District, SubDistrict } from '@/services/addressService';

interface AddressAutocompleteProps {
    address?: string;
    subDistrict?: string;
    district?: string;
    province?: string;
    zipCode?: string;
    onChange: (address: AddressSearchResult) => void;
    error?: boolean;
    helperText?: string;
    // Backward compatibility (optional)
    value?: string;
    label?: string;
}

export const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
    address = '',
    subDistrict = '',
    district = '',
    province = '',
    zipCode = '',
    onChange,
    error,
    helperText,
    value, // Ignored in favor of specific fields if provided, or mapped to address
}) => {
    const [provinces, setProvinces] = useState<Province[]>([]);
    const [districts, setDistricts] = useState<District[]>([]);
    const [subDistricts, setSubDistricts] = useState<SubDistrict[]>([]);

    const [selectedProvince, setSelectedProvince] = useState<Province | null>(null);
    const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
    const [selectedSubDistrict, setSelectedSubDistrict] = useState<SubDistrict | null>(null);
    
    // Use value as address if address prop is empty (backward compat)
    const [localAddress, setLocalAddress] = useState(address || value || '');
    const [localZipCode, setLocalZipCode] = useState(zipCode);

    // Load provinces on mount
    useEffect(() => {
        addressService.getProvinces().then(setProvinces);
    }, []);

    // Sync props to state
    useEffect(() => {
        setLocalAddress(address || value || '');
    }, [address, value]);

    useEffect(() => {
        setLocalZipCode(zipCode);
    }, [zipCode]);

    // Hydration: Province
    useEffect(() => {
        if (province && provinces.length > 0) {
            // Only update if not already selected or different
            if (!selectedProvince || selectedProvince.nameTh !== province) {
                const p = provinces.find(p => p.nameTh === province);
                if (p) setSelectedProvince(p);
            }
        } else if (!province) {
            setSelectedProvince(null);
        }
    }, [province, provinces, selectedProvince]);

    // Hydration: District
    useEffect(() => {
        if (district && districts.length > 0) {
             if (!selectedDistrict || selectedDistrict.nameTh !== district) {
                 const d = districts.find(d => d.nameTh === district);
                 if (d) setSelectedDistrict(d);
             }
        } else if (!district) {
            setSelectedDistrict(null);
        }
    }, [district, districts, selectedDistrict]);

    // Hydration: SubDistrict
    useEffect(() => {
        if (subDistrict && subDistricts.length > 0) {
             if (!selectedSubDistrict || selectedSubDistrict.nameTh !== subDistrict) {
                 const s = subDistricts.find(s => s.nameTh === subDistrict);
                 if (s) setSelectedSubDistrict(s);
             }
        } else if (!subDistrict) {
            setSelectedSubDistrict(null);
        }
    }, [subDistrict, subDistricts, selectedSubDistrict]);

    // Load districts when province changes
    useEffect(() => {
        if (selectedProvince) {
            addressService.getDistricts(selectedProvince.id).then(setDistricts);
        } else {
            setDistricts([]);
            setSubDistricts([]);
        }
    }, [selectedProvince]);

    // Load sub-districts when district changes
    useEffect(() => {
        if (selectedDistrict) {
            addressService.getSubDistricts(selectedDistrict.id).then(setSubDistricts);
        } else {
            setSubDistricts([]);
        }
    }, [selectedDistrict]);

    const notifyChange = (addr: string, sub: string, dist: string, prov: string, zip: string) => {
        onChange({
            address: addr,
            subDistrict: sub,
            district: dist,
            province: prov,
            zipCode: parseInt(zip) || 0,
            fullAddress: `${addr} ${sub} ${dist} ${prov} ${zip}`.trim()
        });
    };
    return (
        <Grid container spacing={2}>
            <Grid size={12}>
                <TextField
                    fullWidth
                    label="ที่อยู่ (บ้านเลขที่, หมู่, ซอย, ถนน)"
                    value={localAddress}
                    onChange={(e) => {
                        setLocalAddress(e.target.value);
                        notifyChange(e.target.value, selectedSubDistrict?.nameTh || '', selectedDistrict?.nameTh || '', selectedProvince?.nameTh || '', localZipCode);
                    }}
                    error={error}
                    helperText={helperText}
                />
            </Grid>
            <Grid size={6}>
                <Autocomplete
                    options={provinces}
                    getOptionLabel={(option) => option?.nameTh}
                    value={selectedProvince}
                    onChange={(_, newValue) => {
                        setSelectedProvince(newValue);
                        setSelectedDistrict(null);
                        setSelectedSubDistrict(null);
                        setLocalZipCode('');
                        notifyChange(localAddress, '', '', newValue?.nameTh || '', '');
                    }}
                    renderInput={(params) => <TextField {...params} label="จังหวัด" />}
                />
            </Grid>
            <Grid size={6}>
                <Autocomplete
                    options={districts}
                    getOptionLabel={(option) => option?.nameTh}
                    value={selectedDistrict}
                    disabled={!selectedProvince}
                    onChange={(_, newValue) => {
                        setSelectedDistrict(newValue);
                        setSelectedSubDistrict(null);
                        setLocalZipCode('');
                        notifyChange(localAddress, '', newValue?.nameTh || '', selectedProvince?.nameTh || '', '');
                    }}
                    renderInput={(params) => <TextField {...params} label="อำเภอ/เขต" />}
                />
            </Grid>
            <Grid size={6}>
                <Autocomplete
                    options={subDistricts}
                    getOptionLabel={(option) => option?.nameTh}
                    value={selectedSubDistrict}
                    disabled={!selectedDistrict}
                    onChange={(_, newValue) => {
                        setSelectedSubDistrict(newValue);
                        if (newValue) {
                            setLocalZipCode(newValue.zipCode.toString());
                            notifyChange(localAddress, newValue.nameTh, selectedDistrict?.nameTh || '', selectedProvince?.nameTh || '', newValue.zipCode.toString());
                        } else {
                            notifyChange(localAddress, '', selectedDistrict?.nameTh || '', selectedProvince?.nameTh || '', localZipCode);
                        }
                    }}
                    renderInput={(params) => <TextField {...params} label="ตำบล/แขวง" />}
                />
            </Grid>
            <Grid size={6}>
                <TextField
                    fullWidth
                    label="รหัสไปรษณีย์"
                    value={localZipCode}
                    onChange={(e) => {
                        setLocalZipCode(e.target.value);
                        notifyChange(localAddress, selectedSubDistrict?.nameTh || '', selectedDistrict?.nameTh || '', selectedProvince?.nameTh || '', e.target.value);
                    }}
                />
            </Grid>
        </Grid>
    );
};
